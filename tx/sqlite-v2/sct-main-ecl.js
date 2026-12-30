'use strict';

// ECL that the sqlite-v2 engine does not evaluate itself (some group/attribute cardinality
// combinations, alternate identifiers, attribute-name sets, member filters on older files), evaluated
// by main's own ECL code (tx/cs/cs-snomed.js) over a sqlite-v2 file: the binary structures main's
// ECL reads (tx/sct/structures.js) are replaced by read-through views of the store that answer the
// same calls. Post-coordination does not come here: it is native (sct-native.js).
//
// Built per call: what it reads stays in this call's memo maps. Main's ECL evaluation is async
// (1.0.5), and the engine compiles synchronously, so the result is evaluated first and kept
// (resolveMainEcl: the file is read-only, so a result never goes stale; every file's results share
// one budget of concepts, eclCacheMaxConcepts: keptResults); the compiler then
// reads it (mainEclResult). A compile that needs one not evaluated yet throws NeedsMainEcl, which
// the provider's async entry points answer by evaluating it and compiling again
// (provider.js _compiled).
//
// Addresses: a concept's "index" is (concept_id - 1) * 56, as main's fixed-size records;
// a description's is designation_id * 40; a relationship gets an index the first time it is read.
// Lists (main's refs) and strings are handles allocated on demand.

const { SnomedServices, SnomedFilterContext } = require('../sct/snomed-services');
const { SnomedExpressionServices } = require('../sct/expressions');
const { SnomedTextIndexes } = require('../sct/text-index');
const { ECLNodeType, ECLTokenType } = require('../sct/ecl');
const { KIND } = require('./store');
const { RoaringBitmap32 } = require('roaring-js');
const { Unsupported, Evaluator } = require('./engine/evaluate');
// a description's language, as main's language byte (the one table, shared with main's importer)
const { languageByte } = require('../sct/languages');

const CONCEPT_SIZE = 56;
const DESC_SIZE = 40;
const REL_SIZE = 40;
const NO = 0xFFFFFFFF;
const IS_A = '116680003';
const PRIMITIVE = '900000000000074008';
const INFERRED = '900000000000011006';
const IDENTIFIER_SCHEME_TYPES = { c: 1, i: 4, s: 5 };
// When a bitmap covers at least 1/RANK_SCAN_DENOMINATOR of all concepts and a stored
// rank order exists, scanning order.ids linearly produces sorted concept indexes in O(N)
// without sorting. Smaller bitmaps sort only their own ranks in Uint32Array.
const RANK_SCAN_DENOMINATOR = 4;

/** handles for main's list (refs) and string offsets: numbers, resolved lazily */
class Handles {
  constructor() {
    this.next = 16;
    this.thunks = new Map();
    this.values = new Map();
  }

  value(v) {
    const h = this.next;
    this.next += 4;
    this.values.set(h, v);
    return h;
  }

  lazy(thunk) {
    const h = this.next;
    this.next += 4;
    this.thunks.set(h, thunk);
    return h;
  }

  get(h) {
    if (this.values.has(h)) return this.values.get(h);
    const t = this.thunks.get(h);
    if (!t) throw new Error(`sqlite-v2 adapter: unknown handle ${h}`);
    const v = t();
    this.thunks.delete(h);
    this.values.set(h, v);
    return v;
  }
}

/** the store, read as main's structures */
class V2View {
  constructor(store, opContext = null) {
    this.store = store;
    this.opContext = opContext;
    if (store._mainEclOrder === undefined) {
      store._mainEclOrder = store.db.prepare("SELECT 1 FROM main.ix_order WHERE name = 'rank' LIMIT 1").get() ? store.systemOrder() : null;
    }
    this.order = store._mainEclOrder;
    this.h = new Handles();
    this.rows = new Map();      // concept_id -> row (+ facts)
    this.records = new Map();   // concept index -> main's concept record (concepts().getConcept)
    this.linksCache = new Map(); // concept_id -> linksFrom([id], null, false)
    this.idByCode = new Map();
    this.rels = [];             // relationship records; index = (position + 1) * REL_SIZE
    this.relKey = new Map();
    this.desc = new Map();      // designation_id -> record
    this._propMaps = null;
    const p = store.props;
    this.isAProp = p.get(IS_A);
    this.moduleProp = p.get('moduleId');
    this.defStatusProp = p.get('definitionStatusId');
    this.timeProp = p.get('effectiveTime');
    // attribute properties are the ones named by a concept id
    this.attrProps = new Map();
    for (const [code, def] of p) if (def.attribute && def.kind === 'concept') this.attrProps.set(def.id, code);
    this.literalAttrProps = new Map();
    for (const [code, def] of p) if (def.attribute && def.kind !== 'concept') this.literalAttrProps.set(def.id, code);
  }

  /** the reference sets a concept belongs to (concept indexes), from the stored refset sets */
  refsetsOf(id) {
    if (!this.refsetSets) {
      const S = this.store;
      // (not the reference sets of descriptions: a concept is no member of those)
      const rids = S.refsetIds().filter((rid) => !S.isDescriptionRefset(rid));
      this.refsetSets = [...S.loadSets(KIND.refset, 0, rids)];
    }
    return this.refsetSets.filter(([, bm]) => bm.has(id)).map(([rid]) => this.idx(rid));
  }

  idx(id) { return (this.order ? this.order.rank[id] : id - 1) * CONCEPT_SIZE; }
  idOf(index) {
    const r = index / CONCEPT_SIZE;
    return this.order ? this.order.ids[r] : r + 1;
  }

  conceptId(code) {
    const c = String(code);
    if (!this.idByCode.has(c)) this.idByCode.set(c, this.store.idOf(c));
    return this.idByCode.get(c);
  }

  /** concept links alone, without reading conceptRows or literalsOf */
  linksOf(id) {
    let links = this.linksCache.get(id);
    if (!links) {
      links = this.store.linksFrom([id], null, false);
      this.linksCache.set(id, links);
    }
    return links;
  }

  /** property_id <-> concept index maps for attribute and concrete-literal properties */
  propMaps() {
    if (this._propMaps) return this._propMaps;
    const pidToRelType = new Map();
    const relTypeToAttrPid = new Map();
    const relTypeToLitPid = new Map();
    for (const [pid, code] of this.attrProps) {
      const cid = this.conceptId(code);
      if (cid != null) {
        const idx = this.idx(cid);
        pidToRelType.set(pid, idx);
        relTypeToAttrPid.set(idx, pid);
      }
    }
    for (const [pid, code] of this.literalAttrProps) {
      const cid = this.conceptId(code);
      if (cid != null) {
        const idx = this.idx(cid);
        pidToRelType.set(pid, idx);
        relTypeToLitPid.set(idx, pid);
      }
    }
    this._propMaps = { pidToRelType, relTypeToAttrPid, relTypeToLitPid };
    return this._propMaps;
  }

  /** concept row and its facts, read once per request */
  facts(id) {
    let f = this.rows.get(id);
    if (f) return f;
    const S = this.store;
    const row = S.conceptRows([id]).get(id);
    if (!row) throw new Error(`sqlite-v2 adapter: no concept ${id}`);
    const links = this.linksOf(id);
    const lits = S.literalsOf([id], false);
    f = { row, links, lits };
    this.rows.set(id, f);
    return f;
  }

  code(id) { return this.facts(id).row.code; }

  relIndex(source, pid, group, target, active) {
    const key = source + ':' + pid + ':' + group + ':' + target + ':' + active;
    let i = this.relKey.get(key);
    if (i === undefined) {
      this.rels.push({ source, pid, group, target, active });
      i = this.rels.length * REL_SIZE;
      this.relKey.set(key, i);
    }
    return i;
  }

  relationship(index) {
    const r = this.rels[index / REL_SIZE - 1];
    if (!r) throw new Error('Wrong length index getting snomed relationship Details');
    const type = this.conceptId(this.attrProps.get(r.pid));
    const inferred = this.conceptId(INFERRED);
    return {
      source: this.idx(r.source), target: this.idx(r.target), relType: type ? this.idx(type) : 0,
      module: 0, kind: inferred ? this.idx(inferred) : 0, modifier: 0, date: 0,
      active: !!r.active, defining: true, group: r.group, identity: 0n
    };
  }

  /** designation record (main's description) */
  description(did) {
    let d = this.desc.get(did);
    if (d) return d;
    const S = this.store;
    const r = S.designationById(did);
    if (!r) throw new Error('Wrong length index getting snomed Desc Details');
    const acc = r.accs;
    const use = r.useId != null ? S.uses.get(r.useId) : null;
    const useId = use ? this.conceptId(use.code) : null;
    const lang = String(r.language || 'en').toLowerCase().split('-')[0];
    d = {
      // the description's SCTID where the file keeps it (item external_id), else the row id
      iDesc: this.h.value(r.term), active: r.active, id: BigInt(r.sctid != null ? r.sctid : r.id), concept: this.idx(r.conceptId),
      module: 0, kind: useId ? this.idx(useId) : 0, caps: 0, date: 0, lang: languageByte(lang) || 1,
      refsets: acc.length ? this.h.value(acc.map((a) => this.idx(a[0]))) : 0,
      valueses: acc.length ? this.h.value(acc.map((a) => this.h.value([this.idx(a[1]), 1]))) : 0
    };
    this.desc.set(did, d);
    return d;
  }

  effectiveTime(lits) {
    const t = this.timeProp && lits.find((l) => l.p === this.timeProp.id);
    return t ? (daysOf(t.v) ?? 0) : 0;
  }
}

// ---- main's structure interfaces over the view ---------------------------------------------

function strings(v) {
  return { getEntry: (h) => String(v.h.get(h)) };
}

function refs(v) {
  return {
    getReferences: (h) => (h === 0 || h === NO || h == null ? null : v.h.get(h)),
    getLength: (h) => (h === 0 || h === NO || h == null ? 0 : (v.h.get(h) || []).length),
    hasSortedReference: (h, value) => {
      if (h === 0 || h === NO || h == null) return false;
      const list = v.h.get(h);
      if (!list || !list.length) return false;
      let lo = 0;
      let hi = list.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const x = list[mid];
        if (x === value) return true;
        if (x < value) lo = mid + 1;
        else hi = mid - 1;
      }
      return false;
    }
  };
}

function concepts(v) {
  const S = v.store;
  const self = {
    findConcept(identity) {
      const id = v.conceptId(String(identity));
      return id == null ? { found: false, index: 0 } : { found: true, index: v.idx(id) };
    },
    count() { return S.conceptCount; },
    getConceptByCount(ord) { return self.getConcept(ord * CONCEPT_SIZE); },
    conceptExists(index) { return index >= 0 && index % CONCEPT_SIZE === 0 && index / CONCEPT_SIZE < S.conceptCount; },
    getConcept(index) {
      // one record a concept, for the request: each call made a new one, with five handles that are
      // kept until the request ends, and main's ECL reads a concept again for every walk that
      // passes it - >> (<< 64572001): 2.9 million calls for 95,000 concepts, 14.5 million handles, 2.3 GB
      const kept = v.records.get(index);
      if (kept) return kept;
      const id = v.idOf(index);
      const f = v.facts(id);
      const prim = v.defStatusProp && f.links.some((l) => l.p === v.defStatusProp.id && v.code(l.t) === PRIMITIVE);
      const record = {
        index, identity: BigInt(f.row.code),
        flags: (f.row.active ? 0 : 1) | (prim ? 0x10 : 0),
        parents: self.getParent(index),
        descriptions: self.getDescriptions(index),
        inbounds: self.getInbounds(index),
        outbounds: self.getOutbounds(index),
        effectiveTime: v.effectiveTime(f.lits),
        refsets: self.getRefsets(index)
      };
      v.records.set(index, record);
      return record;
    },
    getConceptId(index) { return BigInt(v.code(v.idOf(index))); },
    getIdentity(index) { return BigInt(v.code(v.idOf(index))); },
    getParent(index) {
      const id = v.idOf(index);
      // as main: 0 when there are none (callers read 0 as "no parents")
      const ps = v.linksOf(id).filter((l) => v.isAProp && l.p === v.isAProp.id && l.active).map((l) => v.idx(l.t));
      return ps.length ? v.h.value(ps) : 0;
    },
    getDescriptions(index) {
      const id = v.idOf(index);
      return v.h.lazy(() => S.designationIdsOf(id).map((d) => d * DESC_SIZE));
    },
    getOutbounds(index) {
      const id = v.idOf(index);
      return v.h.lazy(() => v.linksOf(id).filter((l) => v.attrProps.has(l.p)).map((l) => v.relIndex(id, l.p, l.g || 0, l.t, l.active ? 1 : 0)));
    },
    getInbounds(index) {
      const id = v.idOf(index);
      return v.h.lazy(() => S.linksTo(id, false)
        .filter((r) => v.attrProps.has(r.p)).map((r) => v.relIndex(r.s, r.p, r.g, id, r.active)));
    },
    getAllDesc(index) {
      const id = v.idOf(index);
      return v.h.lazy(() => {
        const bm = S.loadSets(KIND.descendants, 0, [id]).get(id);
        if (!bm || !bm.size) return [];
        const out = bm.toArray().map((d) => v.idx(d));
        if (v.order) out.sort((a, b) => a - b);
        return out;
      });
    },
    getDepth(index) {
      // ancestors along the longest is-a path (main stores the depth at import)
      let depth = 0;
      let frontier = [v.idOf(index)];
      const seen = new Set();
      while (frontier.length && depth < 64) {
        const next = [];
        for (const id of frontier) {
          for (const l of v.facts(id).links) if (v.isAProp && l.p === v.isAProp.id && l.active && !seen.has(l.t)) { seen.add(l.t); next.push(l.t); }
        }
        if (!next.length) break;
        depth++;
        frontier = next;
      }
      return depth;
    },
    getModuleId(index) {
      const f = v.facts(v.idOf(index));
      const m = v.moduleProp && f.links.find((l) => l.p === v.moduleProp.id);
      return m ? v.idx(m.t) : 0;
    },
    getStatus(index) { return v.facts(v.idOf(index)).row.active ? 0 : 1; },
    getRefsets(index) {
      const id = v.idOf(index);
      return v.h.lazy(() => v.refsetsOf(id));
    },
    getNormalForm() { return 0; }, // ECL never reads normal forms (expressions do: sct-native.js)
    getStems() { return 0; }
  };
  return self;
}

function relationships(v) {
  return {
    getRelationship: (index) => v.relationship(index),
    // the fields relationship matching needs (main's getRelationshipCore, 1.0.5)
    getRelationshipCore: (index) => {
      const r = v.relationship(index);
      return { source: r.source, target: r.target, relType: r.relType, active: r.active, group: r.group };
    },
    // main's getConceptRelationships keeps active rows only (cs-snomed.js, #331)
    isActive: (index) => v.relationship(index).active,
    count: () => v.rels.length
  };
}

function descriptions(v) {
  return {
    count: () => 0,
    getDescription: (index) => v.description(index / DESC_SIZE),
    conceptByIndex: (index) => v.description(index / DESC_SIZE).concept
  };
}

function descriptionIndex() {
  // not built over the file: the engine answers {{ D id = ... }} itself (item external ids)
  return { findDescription: () => ({ found: false, index: 0 }), count: () => 0 };
}

/** reference sets: one record per refset (record relation, or member set), members sorted by ref */
function refSetIndexAndMembers(v) {
  const S = v.store;
  let list = null;
  const load = () => {
    if (list) return list;
    const defs = S.refsetDefs();
    const ids = [...defs.keys()];
    // simple reference sets are kept only as stored sets (refset sets)
    for (const id of S.refsetIds()) if (!ids.includes(id)) ids.push(id);
    // and the reference sets of descriptions (a language reference set has neither): see members()
    for (const id of S.relations.keys()) if (S.isDescriptionRefset(id) && !ids.includes(id)) ids.push(id);
    const md = S.moduleDependencies;
    list = ids.sort((a, b) => a - b).map((rid) => {
      const def = defs.get(rid);
      const names = def ? def.names : [];
      const types = def ? def.types : [];
      const code = v.code(rid);
      return {
        rid,
        definition: v.idx(rid), filename: v.h.value(''), name: v.h.value(nameFor(code, names)),
        fieldTypes: v.h.value(types.map((t) => IDENTIFIER_SCHEME_TYPES[t] || 5)),
        fieldNames: names.length ? v.h.value(names.map((n) => v.h.value(n))) : 0,
        membersByRef: v.h.lazy(() => members(rid, names, types)),
        membersByName: NO, langs: 0
      };
    });
    if (md && md.length) {
      // module dependencies (meta moduleDependencies): main's ModuleDependency refset, members by the row's module
      list.push({
        definition: NO, filename: v.h.value(''), name: v.h.value('ModuleDependency'), fieldTypes: v.h.value([5, 5]),
        fieldNames: v.h.value([v.h.value('sourceEffectiveTime'), v.h.value('targetEffectiveTime')]),
        membersByRef: v.h.lazy(() => md.map(([module, ref, se, te]) => {
          const m = v.conceptId(module);
          const r = v.conceptId(ref);
          return r ? { id: null, module: m ? v.idx(m) : 0, date: null, kind: 0, ref: v.idx(r), values: v.h.value([v.h.value(se || ''), 5, v.h.value(te || ''), 5]) } : null;
        }).filter(Boolean).sort((a, b) => a.ref - b.ref)),
        membersByName: NO, langs: 0
      });
    }
    return list;
  };
  const strHandles = new Map();
  const strHandle = (s) => {
    let h = strHandles.get(s);
    if (h === undefined) {
      h = v.h.value(s);
      strHandles.set(s, h);
    }
    return h;
  };
  const members = (rid, names, types) => {
    // v4 files keep each row's effectiveTime, module and RF2 order
    const rel = S.relations.get(rid);
    // a reference set of descriptions: one member that is no concept (kind 1, no referenced
    // concept), so that main's ECL sees what it is - it refuses ^ of one that is named ("its
    // members are descriptions, not concepts"), and takes nothing from one in ^ of an expression.
    // With no members at all it read as a reference set with none: ^ 900000000000509007 was empty
    if (S.isDescriptionRefset(rid)) {
      return S.refsetHasRows(rid) ? [{ id: null, module: null, date: null, kind: 1, ref: NO, values: 0 }] : [];
    }
    let rows = S.refsetMemberRows(rid, null, { raw: true, conceptsOnly: true });
    if (!rows.length && !(rel && rel.subjectKind === 'item')) {
      const bm = S.loadSets(KIND.refset, 0, [rid]).get(rid);
      rows = bm ? bm.toArray().map((c) => ({ concept_id: c, f: [] })) : [];
    }
    const out = [];
    convert(rows, types, out);
    out.sort((a, b) => a.ref - b.ref); // stable: rows for one concept stay in RF2 order
    return out;
  };
  /** member rows (refsetMemberRows raw) as main's member records, added to out */
  const convert = (rows, types, out) => {
    // Batch-resolve any node ids in non-concept, non-integer columns once
    const nodeIds = new Set();
    for (const r of rows) {
      const fields = r.f || [];
      for (let i = 0; i < fields.length; i++) {
        if (types[i] !== 'c' && types[i] !== 'i' && typeof fields[i] === 'number') nodeIds.add(fields[i]);
      }
    }
    const nodeCodes = nodeIds.size ? S.codesOfNodes([...nodeIds]) : null;
    for (let idxRow = 0; idxRow < rows.length; idxRow++) {
      if (v.opContext && (idxRow & 4095) === 0) v.opContext.deadCheck('sqlite-v2:main-ecl:refsetMembers');
      const r = rows[idxRow];
      const fields = r.f || [];
      const vals = [];
      for (let i = 0; i < fields.length; i++) {
        const x = fields[i];
        const t = types[i];
        if (t === 'c') {
          const c = typeof x === 'number' ? (x <= S.hi ? x : null) : (x ? v.conceptId(x) : null);
          vals.push(c ? v.idx(c) : 0, 1);
        } else if (t === 'i') {
          vals.push(Number(x), 4);
        } else {
          const s = typeof x === 'number' ? ((nodeCodes && nodeCodes.get(x)) ?? '') : String(x);
          vals.push(strHandle(s), 5);
        }
      }
      const mod = r.module_id != null ? v.idx(r.module_id) : null;
      out.push({ id: null, module: mod, date: r.effective_time != null ? daysOf(String(r.effective_time)) : null, kind: 0, ref: v.idx(r.concept_id), values: vals.length ? v.h.value(vals) : 0 });
    }
  };
  /**
   * Read a reference set's members before main's ECL asks for them, a range of concepts at a time
   * with a pause between (the rows in the order one statement gives them: by concept, then RF2
   * order). Main's code asks for a reference set's members where nothing can pause (getMembers), so
   * all its rows were read and made into records in one piece: 0.2 s for the ICD-10 map of the
   * International edition, 0.4-0.5 s for the US edition's ICD-10-CM map, for any expression that
   * names the map and is evaluated by main's ECL. A reference set with no rows of its own (kept as a
   * stored set) is left to be read when asked for
   */
  const preload = async (rid, opContext) => {
    const rec = load().find((r) => r.rid === rid);
    if (!rec || !v.h.thunks.has(rec.membersByRef)) return;
    const rel = S.relations.get(rid);
    if (!rel || rel.subjectKind === 'item') return;
    const def = S.refsetDefs().get(rid);
    const types = def ? def.types : [];
    const { settings } = require('./settings');
    const range = Math.max(1, settings.memberRangeChunk);
    const out = [];
    for (let lo = 0; lo <= S.hi; lo += range) {
      await pauseIfNeeded(opContext, 'sqlite-v2:main-ecl:refsetMembers');
      convert(S.refsetMemberRows(rid, null, { raw: true, conceptsOnly: true, concepts: [lo, lo + range - 1] }), types, out);
    }
    if (!out.length) return;
    await pauseIfNeeded(opContext, 'sqlite-v2:main-ecl:refsetMembers');
    let sorted = true;
    for (let i = 1; i < out.length && sorted; i++) sorted = out[i - 1].ref <= out[i].ref;
    if (!sorted) out.sort((a, b) => a.ref - b.ref);
    v.h.thunks.delete(rec.membersByRef);
    v.h.values.set(rec.membersByRef, out);
  };
  const index = {
    count: () => load().length,
    getReferenceSet: (i) => { const r = load()[i]; if (!r) throw new Error('Wrong length index getting snomed relationship Details'); return r; },
    getRefSetByConcept: (conceptIndex) => load().findIndex((r) => r.definition === conceptIndex),
    getMembersByConcept: (conceptIndex, byName = false) => { const r = load().find((x) => x.definition === conceptIndex); return r ? (byName ? r.membersByName : r.membersByRef) : 0; }
  };
  const mem = {
    getMembers: (h) => (h === NO || h === 0 || h == null ? null : v.h.get(h)),
    getMember: (h, pos) => {
      if (h === NO || h === 0 || h == null) return null;
      const ms = v.h.get(h);
      return ms && pos >= 0 && pos < ms.length ? ms[pos] : null;
    },
    getMemberCount: (h) => (h === NO || h === 0 || h == null ? 0 : (v.h.get(h) || []).length),
    getMemberRefs: (h) => {
      if (h === NO || h === 0 || h == null) return new Uint32Array(0);
      const ms = v.h.get(h) || [];
      const out = new Uint32Array(ms.length);
      for (let i = 0; i < ms.length; i++) out[i] = ms[i].ref;
      return out;
    },
    getMemberKindsAndValues: (h) => {
      if (h === NO || h === 0 || h == null) return { kinds: new Uint8Array(0), values: new Uint32Array(0) };
      const ms = v.h.get(h) || [];
      const kinds = new Uint8Array(ms.length);
      const values = new Uint32Array(ms.length);
      for (let i = 0; i < ms.length; i++) {
        kinds[i] = ms[i].kind;
        values[i] = ms[i].values;
      }
      return { kinds, values };
    }
  };
  return { index, mem, preload };
}

/** YYYYMMDD -> main's stored date (days since 1899-12-30) */
function daysOf(s) {
  const t = String(s).replace(/-/g, '');
  if (!/^\d{8}$/.test(t)) return null;
  return Math.round((Date.UTC(+t.substring(0, 4), +t.substring(4, 6) - 1, +t.substring(6, 8)) - Date.UTC(1899, 11, 30)) / 86400000);
}

function nameFor(code, names) {
  if (code === '900000000000534007') return 'ModuleDependency';
  return names.length ? 'cRefset' : 'Refset';
}

// ---- main's services and provider over the view --------------------------------------------

/**
 * SnomedServices (main) answering from a sqlite-v2 file. Built for one request.
 * @param {import('./snomed').SnomedV2Factory} factory
 */
function servicesFor(factory, opContext = null) {
  const store = factory.store;
  if (!factory.version) factory = { store, version: () => store.version, edition: () => store.cs.edition };
  const v = new V2View(store, opContext);
  // a real (empty) instance, for its class-field methods; its structures are replaced below
  const sv = new SnomedServices({ identifiers: [], concreteValues: null, textIndexes: noTextIndexes() });
  sv.strings = strings(v);
  sv.words = { getEntry: () => null, getString: () => '', count: () => 0 };
  sv.stems = { getEntry: () => null, getString: () => '', count: () => 0 };
  sv._textIndex = null;
  sv._textIndexPromise = null;
  sv.refs = refs(v);
  sv.descriptions = descriptions(v);
  sv.descriptionIndex = descriptionIndex();
  sv.concepts = concepts(v);
  sv.relationships = relationships(v);
  const rs = refSetIndexAndMembers(v);
  sv.refSetIndex = rs.index;
  sv.refSetMembers = rs.mem;
  sv._v2PreloadMembers = rs.preload;
  sv.versionUri = factory.version();
  const vd = /\/version\/(\d{8})$/.exec(sv.versionUri);
  sv.versionDate = vd ? vd[1] : null;
  sv.edition = factory.edition();
  sv.version = vd ? vd[1] : null;
  sv.totalCount = store.conceptCount;
  const isa = v.conceptId(IS_A);
  sv.isAIndex = isa ? v.idx(isa) : 0;
  const root = v.conceptId('138875005');
  sv.activeRoots = root ? [v.idx(root)] : [];
  sv.inactiveRoots = [];
  sv.defaultLanguage = languageByte(store.defaultLanguage) || 1;
  sv.isTesting = /\/xsct\//.test(sv.versionUri);
  sv.expressionServices = new SnomedExpressionServices({
    strings: sv.strings, words: sv.words, stems: sv.stems, refs: sv.refs, descriptions: sv.descriptions,
    descriptionIndex: sv.descriptionIndex, concepts: sv.concepts, relationships: sv.relationships,
    refSetMembers: sv.refSetMembers, refSetIndex: sv.refSetIndex
  }, sv.isAIndex);
  // whole-edition enumerations come from the stored sets, without reading each concept
  sv._eclEnumerateAllConcepts = (oc) => {
    const out = bitmapToSortedIndices(v, store.all(), oc || v.opContext, 'ecl:enumerateAllConcepts');
    out._isAllConcepts = true;
    return out;
  };
  // SQLite-backed fallback loops do per-concept DB reads; check yield every 32 iterations
  sv._eclYieldStride = 32;
  sv._v2EvalRefined = (baseCtx, refinement, opContext) => v2EvalRefined(sv, v, baseCtx, refinement, opContext);

  // Wildcard hierarchy operators (< *, <! *, > *, >! *, << *, >> *, <<! *, >>! *) and
  // whole-edition top/bottom (!!> *, !!< *) answered directly from the store's precomputed
  // hierarchy bitsets (ix_set hasProp(is-a), active \ leaf) instead of per-concept parent/child
  // SQLite queries across the full edition (5-20s -> <30ms).
  const origApplyOperatorToSet = sv._eclApplyOperatorToSet;
  sv._eclApplyOperatorToSet = async function (ctx, operator, opContext) {
    const oc = opContext || v.opContext;
    if (ctx && ctx.eclWildcard && (!ctx.descendants || ctx.descendants.length === 0)) {
      await pauseIfNeeded(oc, 'ecl:operatorOnSet');
      switch (operator) {
        case ECLTokenType.DESCENDANT_OR_SELF_OF:
        case ECLTokenType.ANCESTOR_OR_SELF_OF:
        case ECLTokenType.CHILD_OR_SELF_OF:
        case ECLTokenType.PARENT_OR_SELF_OF:
          return sv._eclWildcard();
        case ECLTokenType.DESCENDANT_OF:
        case ECLTokenType.CHILD_OF:
          return v2WildcardResult(v, store.hierarchyHasParent(), oc, 'ecl:operatorOnSet');
        case ECLTokenType.ANCESTOR_OF:
        case ECLTokenType.PARENT_OF:
          return v2WildcardResult(v, store.hierarchyHasChild(), oc, 'ecl:operatorOnSet');
        default:
          break;
      }
    }
    // a hierarchy operator on a set of concepts: from the stored sets, as the engine does
    // (Evaluator._hier: the members' descendants or children sets, read in chunks; their ancestors a
    // level at a time), not a walk from each member through main's concept records
    const dir = SET_OPERATORS[operator];
    if (dir && ctx && !ctx.eclWildcard && (store.hierarchy || dir[0] === 'desc' || dir[0] === 'anc')) {
      return v2HierarchyOfSet(v, sv._eclToIndexArray(ctx), dir[0], dir[1], oc, 'ecl:operatorOnSet');
    }
    return origApplyOperatorToSet.call(sv, ctx, operator, oc);
  };

  const origTopOrBottom = sv._eclTopOrBottom;
  sv._eclTopOrBottom = async function (set, top, opContext) {
    const oc = opContext || v.opContext;
    if (set && set._isAllConcepts === true) {
      await pauseIfNeeded(oc, 'ecl:topBottom');
      const excluded = top ? store.hierarchyHasParent() : store.hierarchyHasChild();
      return v2WildcardResult(v, RoaringBitmap32.andNot(store.all(), excluded), oc, 'ecl:topBottom');
    }
    // !!> / !!< of a set: from the members' stored descendants sets
    if (Array.isArray(set)) return v2HierarchyOfSet(v, set, top ? 'top' : 'bottom', false, oc, 'ecl:topBottom');
    return origTopOrBottom.call(sv, set, top, oc);
  };
  sv._v2 = v;
  sv.activeConceptCount = () => store.active().size;
  // read when first used
  // the alternate identifiers, read for the concept or identifier asked about (AlternateIds); the
  // modules that carry them (unused by main's ECL) the first time they're wanted
  sv.identifiersByConcept = new AlternateIdsOfConcept(sv, v);
  sv.conceptsByIdentifier = new ConceptsOfAlternateId(v);
  lazyField(sv, ['identifierModules'], () => loadIdentifierModules(sv, v));
  sv.concreteValues = new ConcreteValues(v);
  return sv;
}

function lazyField(obj, names, load) {
  let done = false;
  for (const n of names) {
    Object.defineProperty(obj, n, {
      configurable: true, enumerable: true,
      get() {
        if (!done) { done = true; for (const m of names) Object.defineProperty(obj, m, { value: undefined, writable: true, configurable: true, enumerable: true }); load(); }
        return obj[n];
      },
      set(x) { Object.defineProperty(obj, n, { value: x, writable: true, configurable: true, enumerable: true }); }
    });
  }
}

/** a concept's module, as main has it (the code, '' for none) */
function moduleOf(sv, v, conceptId) {
  const modIdx = sv.concepts.getModuleId(v.idx(conceptId));
  return modIdx ? String(sv.concepts.getConceptId(modIdx)) : '';
}

// main's identifier maps (#loadIdentifiers), read for what is asked about. The edition's were all
// read into maps for each request: tx.fhir.org, 2026-12: << LOINC#2160-0 on the SNOMED CT LOINC
// extension, 1.6 s a request, holding the event loop for 1-2 s

/** identifiersByConcept: get(concept code) -> [{scheme, module, code}] */
class AlternateIdsOfConcept {
  constructor(sv, v) {
    this.sv = sv;
    this.v = v;
  }

  get(conceptCode) {
    const S = this.v.store;
    const id = S.idOf(String(conceptCode));
    if (id == null) return undefined;
    const rows = S.alternateIdRowsOf(id);
    if (!rows.length) return undefined;
    const module = moduleOf(this.sv, this.v, id);
    return rows.map((r) => ({ scheme: this.v.code(r.scheme_id), module, code: r.identifier }));
  }

  has(conceptCode) {
    return this.get(conceptCode) !== undefined;
  }
}

/** conceptsByIdentifier: get(scheme + '|' + identifier) -> [concept code] */
class ConceptsOfAlternateId {
  constructor(v) {
    this.v = v;
  }

  get(key) {
    const k = String(key);
    const bar = k.indexOf('|');
    if (bar < 0) return undefined;
    const S = this.v.store;
    const schemeId = S.idOf(k.substring(0, bar));
    if (schemeId == null) return undefined;
    const codes = S.codesByAlternateId(schemeId, k.substring(bar + 1));
    return codes.length ? codes.map(String) : undefined;
  }

  has(key) {
    return this.get(key) !== undefined;
  }
}

/** main's identifierModules (module -> Set of schemes), from the identifier rows */
function loadIdentifierModules(sv, v) {
  sv.identifierModules = new Map();
  const rows = v.store.allAlternateIds();
  for (let i = 0; i < rows.length; i++) {
    if (v.opContext && (i & 4095) === 0) v.opContext.deadCheck('sqlite-v2:main-ecl:identifiers');
    const r = rows[i];
    const module = moduleOf(sv, v, r.concept_id);
    if (!sv.identifierModules.has(module)) sv.identifierModules.set(module, new Set());
    sv.identifierModules.get(module).add(v.code(r.scheme_id));
  }
}

/**
 * main's concreteValues (concept index -> [{relType, group, concrete}]), from the concept literals of
 * attribute properties, read for the concepts asked about: get(idx) for one, ofIds(ids) for a chunk
 * of the refinement's candidates (v2EvalRefinedIds). The whole edition's were read into a map for
 * each request: tx.fhir.org, 2026-12: an ECL with a concrete value on the UK edition (dm+d
 * strengths), 1-3.6 s a request, holding the event loop for up to 2 s
 */
class ConcreteValues {
  constructor(v) {
    this.v = v;
    this.pids = [...v.literalAttrProps.keys()];
  }

  /** store concept id -> [{relType, group, concrete}], for some store concept ids (one statement) */
  ofIds(ids) {
    const out = new Map();
    if (!this.pids.length || !ids.length) return out;
    for (const r of this.v.store.literalRowsOf(this.pids, ids)) {
      const cv = concreteValue(this.v, r);
      if (!cv) continue;
      let list = out.get(r.concept_id);
      if (!list) out.set(r.concept_id, list = []);
      list.push(cv);
    }
    return out;
  }

  /** for a concept index, as main's map */
  get(idx) {
    const id = this.v.idOf(idx);
    return id == null ? undefined : this.ofIds([id]).get(id);
  }
}

/** one concept literal of an attribute property as main has a concrete value; null if the attribute isn't known */
function concreteValue(v, r) {
  const type = v.conceptId(v.literalAttrProps.get(r.property_id));
  if (!type) return null;
  let value;
  if (typeof r.value === 'number') value = { kind: 'number', value: r.value, decimal: !Number.isInteger(r.value) };
  else if (/^#-?\d+(\.\d+)?$/.test(String(r.value))) value = { kind: 'number', value: Number(String(r.value).substring(1)), decimal: String(r.value).includes('.') };
  else if (/^(true|false)$/i.test(String(r.value))) value = { kind: 'boolean', value: String(r.value).toLowerCase() === 'true' };
  else value = { kind: 'string', value: String(r.value).replace(/^"(.*)"$/, '$1') };
  return { relType: v.idx(type), group: r.group_id || 0, concrete: value };
}

/**
 * An ECL expression the engine does not evaluate itself, by main's ECL over this file: the concept
 * ids (a bitmap). Errors are main's (INVALID_ECL / UNSUPPORTED_ECL).
 */
/** an empty text index section (main's ECL only uses it to narrow term filters: none, no narrowing) */
let NO_TEXT_INDEXES = null;
function noTextIndexes() {
  return NO_TEXT_INDEXES || (NO_TEXT_INDEXES = new SnomedTextIndexes([], new Map()).serialize());
}

/** description moduleId / effectiveTime are not stored in the file (description() has 0 for both) */
function assertSupportedByFile(node) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const x of node) assertSupportedByFile(x); return; }
  if (node.kind === 'D' && Array.isArray(node.filters)) {
    for (const f of node.filters) {
      const field = f && f.field ? String(f.field).toLowerCase() : '';
      if (field === 'moduleid' || field === 'effectivetime') {
        throw new Error(`Unsupported ECL description filter ${f.field}: the edition files hold no description ${field === 'moduleid' ? 'modules' : 'effective times'}`);
      }
    }
  }
  for (const v of Object.values(node)) assertSupportedByFile(v);
}

// ---- batched refinement evaluation over sqlite-v2 ------------------------------------------

// Concepts per batched IN(...) query on link/ix_in: amortizes SQLite dispatch while yielding every few ms
const REFINE_CHUNK = 4096;
// Contiguous concept_id span per link PK range scan: walks ~534k concepts in ~33 chunks for regular yields
const REFINE_RANGE_CHUNK = 16384;
// Target concept_ids per batched ix_set / ix_in lookup in v2Bound: keeps json_each batches compact
const BOUND_PROP_CHUNK = 500;
// Max attribute properties for exact (prop, target) ix_set lookups: keeps worst-case lookups <= 8 * 2000
const BOUND_MAX_PROP_PIDS = 8;
// Max target concepts for exact ix_set prop / wildcard ix_in lookups before falling back to hasProp or scan
const BOUND_MAX_TARGET_VALUES = 2000;
// Max attribute properties for ORing hasProp bitmaps: covers typical attribute subtrees without scanning all ~130 props
const BOUND_MAX_HAS_PROP_PIDS = 64;
// Max source concepts for reverse (R attr = V) link-PK expansion: 10k sources fit in ~3 batched chunks vs full scan
const BOUND_MAX_REVERSE_SOURCES = 10000;
// Max attribute properties for reverse (R attr != / = *) target scans: bounds full ix_in property walks
const BOUND_MAX_REVERSE_PIDS = 16;

async function pauseIfNeeded(opContext, place) {
  if (!opContext) return;
  if (typeof opContext.checkAndYield === 'function') await opContext.checkAndYield(place);
  else opContext.deadCheck(place);
}

/** Whether a role group must hold at least one active outbound link of a named concept attribute */
function needsNamedOutbound(node) {
  if (!node) return false;
  if (node.type === ECLNodeType.ATTRIBUTE) {
    const min = node.cardinality ? node.cardinality.min : 1;
    if (!(min >= 1) || node.reverse) return false;
    const resolved = node._eclResolved;
    return !!resolved && !resolved.concrete && !resolved.types.any;
  }
  if (node.type === ECLNodeType.ATTRIBUTE_SET) {
    const attrs = node.attributes || [];
    if (!attrs.length) return false;
    return node.operator === 'OR' ? attrs.every(needsNamedOutbound) : attrs.some(needsNamedOutbound);
  }
  return false;
}

/** Whether every attribute in `node` sits inside an AttributeGroup (so group 0 links are unused) */
function allInsideGroup(node) {
  if (!node) return false;
  if (node.type === ECLNodeType.ATTRIBUTE_GROUP) return true;
  if (node.type === ECLNodeType.ATTRIBUTE_SET) {
    const attrs = node.attributes || [];
    return attrs.length > 0 && attrs.every(allInsideGroup);
  }
  return false;
}

/**
 * Which link property_ids and group filter a refinement reads: outPids / inPids are Set<pid> when
 * bounded, or null when all attribute link properties must be read.
 */
function v2RefinementScope(v, refinement, needs) {
  const { relTypeToAttrPid } = v.propMaps();
  let allOut = false;
  let allIn = false;
  const outSet = new Set();
  const inSet = new Set();

  const walk = (node, inUnboundedGroup) => {
    if (!node) return;
    if (node.type === ECLNodeType.ATTRIBUTE) {
      const resolved = node._eclResolved;
      if (!resolved || resolved.concrete) return;
      if (node.reverse) {
        if (resolved.types.any) allIn = true;
        else for (const t of resolved.types.types) { const p = relTypeToAttrPid.get(t); if (p != null) inSet.add(p); }
      } else if (resolved.types.any) {
        allOut = true;
      } else {
        for (const t of resolved.types.types) { const p = relTypeToAttrPid.get(t); if (p != null) outSet.add(p); }
      }
      return;
    }
    if (node.type === ECLNodeType.ATTRIBUTE_GROUP) {
      const attrs = node.attributes || [];
      const bounded = attrs.some(needsNamedOutbound);
      if (!bounded) {
        allOut = true;
        if (needs.inbound) allIn = true;
      }
      for (const a of attrs) walk(a, inUnboundedGroup || !bounded);
      return;
    }
    if (node.type === ECLNodeType.ATTRIBUTE_SET) {
      for (const a of node.attributes || []) walk(a, inUnboundedGroup);
      return;
    }
    allOut = true;
    allIn = true;
  };
  walk(refinement, false);

  let inPids = null;
  if (needs.inbound && !allIn) {
    inPids = new Set(inSet);
    if (!needs.inboundIsA && v.isAProp) inPids.delete(v.isAProp.id);
  }
  return {
    outPids: allOut ? null : outSet,
    inPids,
    onlyGroupedOut: allInsideGroup(refinement)
  };
}

/**
 * Store-backed candidate superset (concept_ids) for a refinement, or null when unbounded.
 * Never drops a matching concept: every candidate is still verified by _refinementMatches.
 */
async function v2Bound(v, node, baseSize, inGroup, opContext) {
  if (!node) return null;
  const S = v.store;
  if (node.type === ECLNodeType.ATTRIBUTE_SET) {
    const attrs = node.attributes || [];
    if (node.operator === 'OR') {
      const parts = [];
      for (const a of attrs) {
        const b = await v2Bound(v, a, baseSize, inGroup, opContext);
        if (!b) return null;
        if (b.size) parts.push(b);
      }
      return parts.length ? RoaringBitmap32.orMany(parts) : new RoaringBitmap32();
    }
    let acc = null;
    for (const a of attrs) {
      const b = await v2Bound(v, a, baseSize, inGroup, opContext);
      if (!b) continue;
      acc = acc ? RoaringBitmap32.and(acc, b) : b;
      if (acc.size === 0) return acc;
    }
    return acc;
  }
  if (node.type === ECLNodeType.ATTRIBUTE_GROUP) {
    const min = node.cardinality ? node.cardinality.min : 1;
    if (!(min >= 1)) return null;
    let acc = null;
    for (const a of node.attributes || []) {
      const b = await v2Bound(v, a, baseSize, true, opContext);
      if (!b) continue;
      acc = acc ? RoaringBitmap32.and(acc, b) : b;
      if (acc.size === 0) return acc;
    }
    return acc;
  }
  if (node.type !== ECLNodeType.ATTRIBUTE) return null;

  const min = node.cardinality ? node.cardinality.min : 1;
  if (!(min >= 1)) return null;
  const resolved = node._eclResolved;
  if (!resolved) return null;
  const { types, valueSet, anyValue, concrete } = resolved;
  const { relTypeToAttrPid, relTypeToLitPid } = v.propMaps();

  if (concrete) {
    if (node.reverse) return new RoaringBitmap32();
    const pids = types.any
      ? [...v.literalAttrProps.keys()]
      : [...types.types].map((t) => relTypeToLitPid.get(t)).filter((p) => p != null);
    if (!pids.length) return new RoaringBitmap32();
    const parts = [];
    for (const pid of pids) {
      await pauseIfNeeded(opContext, 'ecl:refinementCandidates');
      const bm = S.getSet(KIND.hasProp, pid, 0);
      if (bm && bm.size) parts.push(bm);
    }
    return parts.length ? RoaringBitmap32.orMany(parts) : new RoaringBitmap32();
  }

  const pids = types.any
    ? null
    : [...types.types].map((t) => relTypeToAttrPid.get(t)).filter((p) => p != null);
  if (pids && !pids.length) return new RoaringBitmap32();
  const notEquals = node.comparison && node.comparison.operator === ECLTokenType.NOT_EQUALS;

  if (!node.reverse) {
    if (!notEquals && !anyValue) {
      if (!valueSet || valueSet.size === 0) return new RoaringBitmap32();
      if (pids && pids.length <= BOUND_MAX_PROP_PIDS && valueSet.size <= BOUND_MAX_TARGET_VALUES && valueSet.size < baseSize) {
        const targetIds = [];
        for (const idx of valueSet) targetIds.push(v.idOf(idx));
        const parts = [];
        for (const pid of pids) {
          const vk = (S.propsById.get(pid) || {}).shape === 'both' ? 1 : 0;
          for (let i = 0; i < targetIds.length; i += BOUND_PROP_CHUNK) {
            await pauseIfNeeded(opContext, 'ecl:refinementCandidates');
            const sets = S.loadSets(KIND.prop, pid, targetIds.slice(i, i + BOUND_PROP_CHUNK), null, null, vk);
            for (const bm of sets.values()) if (bm.size) parts.push(bm);
          }
        }
        return parts.length ? RoaringBitmap32.orMany(parts) : new RoaringBitmap32();
      }
      if (pids && pids.length <= BOUND_MAX_HAS_PROP_PIDS) {
        const parts = [];
        for (const pid of pids) {
          await pauseIfNeeded(opContext, 'ecl:refinementCandidates');
          const bm = S.getSet(KIND.hasProp, pid, 0);
          if (bm && bm.size) parts.push(bm);
        }
        return parts.length ? RoaringBitmap32.orMany(parts) : new RoaringBitmap32();
      }
      if (!pids && valueSet.size <= BOUND_MAX_TARGET_VALUES && valueSet.size < baseSize) {
        const targetIds = [];
        for (const idx of valueSet) targetIds.push(v.idOf(idx));
        const out = new RoaringBitmap32();
        for (let i = 0; i < targetIds.length; i += BOUND_PROP_CHUNK) {
          await pauseIfNeeded(opContext, 'ecl:refinementCandidates');
          for (const [, s, p, g] of S.activeLinksToRaw(targetIds.slice(i, i + BOUND_PROP_CHUNK), null)) {
            if (v.attrProps.has(p) && (!inGroup || g > 0)) out.add(s);
          }
        }
        return out;
      }
      return null;
    }
    // `!=` or `= *` with min >= 1 requires at least one active link of one of the named attributes
    if (pids && pids.length <= BOUND_MAX_HAS_PROP_PIDS) {
      const parts = [];
      for (const pid of pids) {
        await pauseIfNeeded(opContext, 'ecl:refinementCandidates');
        const bm = S.getSet(KIND.hasProp, pid, 0);
        if (bm && bm.size) parts.push(bm);
      }
      return parts.length ? RoaringBitmap32.orMany(parts) : new RoaringBitmap32();
    }
    return null;
  }

  // Reversed attribute (`R attr ...`)
  if (!notEquals && !anyValue) {
    if (!valueSet || valueSet.size === 0) return new RoaringBitmap32();
    if (valueSet.size <= BOUND_MAX_REVERSE_SOURCES && valueSet.size < baseSize) {
      const sourceIds = [];
      for (const idx of valueSet) sourceIds.push(v.idOf(idx));
      const out = new RoaringBitmap32();
      for (let i = 0; i < sourceIds.length; i += REFINE_CHUNK) {
        await pauseIfNeeded(opContext, 'ecl:refinementCandidates');
        for (const [, p, , t] of S.activeLinksFromRaw(sourceIds.slice(i, i + REFINE_CHUNK), pids, inGroup)) {
          if (pids || v.attrProps.has(p)) out.add(t);
        }
      }
      return out;
    }
    return null;
  }
  if (pids && pids.length <= BOUND_MAX_REVERSE_PIDS) {
    const out = new RoaringBitmap32();
    for (const pid of pids) {
      await pauseIfNeeded(opContext, 'ecl:refinementCandidates');
      for (const tid of S.activeLinkTargetsOfProp(pid)) {
        if (Number.isInteger(tid) && tid >= S.lo && tid <= S.hi) out.add(tid);
      }
    }
    return out;
  }
  return null;
}

/**
 * Evaluate a single refinement (after _eclPrepareRefinement) over a sqlite-v2 store, returning a
 * RoaringBitmap32 of matching concept_ids. Splits top-level OR branches so each branch uses its
 * own candidate bound and inbound/outbound scope.
 */
async function v2EvalRefinedIds(sv, v, baseIsWildcard, baseIdsBm, baseSize, refinement, opContext) {
  if (refinement.type === ECLNodeType.ATTRIBUTE_SET && refinement.operator === 'OR' && (refinement.attributes || []).length > 1) {
    const parts = [];
    for (const branch of refinement.attributes) {
      const bm = await v2EvalRefinedIds(sv, v, baseIsWildcard, baseIdsBm, baseSize, branch, opContext);
      if (bm.size) parts.push(bm);
    }
    return parts.length ? RoaringBitmap32.orMany(parts) : new RoaringBitmap32();
  }

  const S = v.store;
  const bound = await v2Bound(v, refinement, baseSize, false, opContext);
  let candBm = null;
  if (baseIsWildcard) {
    if (bound !== null) candBm = RoaringBitmap32.and(bound, S.all());
  } else {
    candBm = bound !== null ? RoaringBitmap32.and(baseIdsBm, bound) : baseIdsBm;
  }
  if (candBm && candBm.size === 0) return new RoaringBitmap32();

  const needs = sv._refinementNeeds(refinement);
  const scope = v2RefinementScope(v, refinement, needs);
  const { pidToRelType } = v.propMaps();
  const isAPid = v.isAProp ? v.isAProp.id : null;

  // Fast path A: full-edition wildcard scan with no inbound/concrete needs — range-scan link PK
  if (baseIsWildcard && candBm === null && !needs.inbound && !needs.concrete) {
    const emptyMatches = sv._refinementMatches([], refinement, opContext);
    const allBm = S.all();
    const out = emptyMatches ? allBm.clone() : new RoaringBitmap32();
    const wantPids = scope.outPids;
    for (let lo = S.lo; lo <= S.hi; lo += REFINE_RANGE_CHUNK) {
      await pauseIfNeeded(opContext, 'ecl:refined');
      const hi = Math.min(lo + REFINE_RANGE_CHUNK - 1, S.hi);
      const rows = S.activeLinksInRange(lo, hi, scope.onlyGroupedOut);
      let curId = -1;
      let rels = [];
      const flush = () => {
        if (curId < 0) return;
        const ok = sv._refinementMatches(rels, refinement, opContext);
        if (emptyMatches) {
          if (!ok) out.remove(curId);
        } else if (ok && allBm.has(curId)) {
          out.add(curId);
        }
        rels = [];
      };
      for (let i = 0; i < rows.length; i++) {
        const [s, p, g, t] = rows[i];
        if (wantPids ? !wantPids.has(p) : !v.attrProps.has(p)) continue;
        const relType = pidToRelType.get(p);
        if (relType === undefined) continue;
        if (s !== curId) {
          flush();
          curId = s;
        }
        rels.push({ active: true, relType, group: g || 0, target: v.idx(t), source: v.idx(s) });
      }
      flush();
    }
    return out;
  }

  // Fast path B: batched SQL over explicit candidate concept_ids
  const candIds = (candBm || S.all()).toArray();
  const out = new RoaringBitmap32();
  const concrete = needs.concrete ? sv.concreteValues : null;
  const wantOutPids = scope.outPids;
  const wantInPids = scope.inPids;
  const skipOut = wantOutPids !== null && wantOutPids.size === 0;
  const skipIn = !needs.inbound || (wantInPids !== null && wantInPids.size === 0);

  for (let i = 0; i < candIds.length; i += REFINE_CHUNK) {
    await pauseIfNeeded(opContext, 'ecl:refined');
    const chunk = candIds.slice(i, i + REFINE_CHUNK);
    const byId = new Map();
    const concreteMap = concrete ? concrete.ofIds(chunk) : null;
    if (!skipOut) {
      const rows = S.activeLinksFromRaw(chunk, wantOutPids, scope.onlyGroupedOut);
      for (let j = 0; j < rows.length; j++) {
        const [s, p, g, t] = rows[j];
        if (!wantOutPids && !v.attrProps.has(p)) continue;
        const relType = pidToRelType.get(p);
        if (relType === undefined) continue;
        let list = byId.get(s);
        if (!list) byId.set(s, list = []);
        list.push({ active: true, relType, group: g || 0, target: v.idx(t), source: v.idx(s) });
      }
    }
    if (!skipIn) {
      const inRows = S.activeLinksToRaw(chunk, wantInPids);
      for (let j = 0; j < inRows.length; j++) {
        const [t, s, p, g] = inRows[j];
        if (scope.onlyGroupedOut && !g) continue;
        if (!wantInPids && !v.attrProps.has(p)) continue;
        if (!needs.inboundIsA && p === isAPid) continue;
        const relType = pidToRelType.get(p);
        if (relType === undefined) continue;
        let list = byId.get(t);
        if (!list) byId.set(t, list = []);
        list.push({ active: true, relType, group: g || 0, target: v.idx(t), source: v.idx(s), inbound: true });
      }
    }
    for (let j = 0; j < chunk.length; j++) {
      const id = chunk[j];
      let rels = byId.get(id);
      if (concreteMap) {
        const cvs = concreteMap.get(id);
        if (cvs && cvs.length) {
          rels = rels ? rels.slice() : [];
          for (let k = 0; k < cvs.length; k++) {
            const cv = cvs[k];
            rels.push({ active: true, relType: cv.relType, group: cv.group, target: -1, concrete: cv.concrete });
          }
        }
      }
      if (sv._refinementMatches(rels || [], refinement, opContext)) out.add(id);
    }
  }
  return out;
}

async function v2EvalRefined(sv, v, baseCtx, refinement, opContext) {
  await pauseIfNeeded(opContext, 'ecl:refined');
  const baseIsWildcard = baseCtx.eclWildcard && (!baseCtx.descendants || baseCtx.descendants.length === 0);
  let baseArr = null;
  let baseIdsBm = null;
  let baseSize;
  if (baseIsWildcard) {
    baseSize = v.store.conceptCount;
  } else {
    baseArr = sv._eclToIndexArray(baseCtx);
    baseSize = baseArr.length;
    if (baseSize === 0) {
      const empty = new SnomedFilterContext();
      empty.descendants = [];
      return empty;
    }
    const ids = new Uint32Array(baseSize);
    for (let i = 0; i < baseSize; i++) ids[i] = v.idOf(baseArr[i]);
    baseIdsBm = new RoaringBitmap32(ids);
  }
  const matchedBm = await v2EvalRefinedIds(sv, v, baseIsWildcard, baseIdsBm, baseSize, refinement, opContext);
  const result = new SnomedFilterContext();
  if (baseIsWildcard) {
    const ids = matchedBm.toArray();
    const out = new Array(ids.length);
    for (let i = 0; i < ids.length; i++) out[i] = v.idx(ids[i]);
    if (v.order) out.sort((a, b) => a - b);
    result.descendants = out;
  } else {
    const out = [];
    for (let i = 0; i < baseArr.length; i++) {
      if (matchedBm.has(v.idOf(baseArr[i]))) out.push(baseArr[i]);
    }
    result.descendants = out;
  }
  return result;
}

/**
 * Convert a RoaringBitmap32 of concept IDs to a plain Array of SnomedServices concept
 * indexes sorted in ascending index order (matching _eclEnumerateAllConcepts().filter(...)).
 */
function bitmapToSortedIndices(v, bm, opContext = null, place = 'ecl:bitmapToSortedIndices') {
  const ctx = opContext || v.opContext;
  if (ctx) ctx.deadCheck(place);
  const n = bm.size;
  if (n === 0) return [];
  const order = v.order;
  if (!order) {
    const ids = bm.toUint32Array();
    const out = new Array(ids.length);
    for (let i = 0; i < ids.length; i++) {
      if (ctx && (i & 4095) === 0) ctx.deadCheck(place);
      out[i] = (ids[i] - 1) * CONCEPT_SIZE;
    }
    if (ctx) ctx.deadCheck(place);
    return out;
  }
  if (n * RANK_SCAN_DENOMINATOR >= v.store.conceptCount) {
    const ids = order.ids;
    const out = new Array(n);
    let pos = 0;
    for (let r = 0; r < ids.length; r++) {
      if (ctx && (r & 4095) === 0) ctx.deadCheck(place);
      if (bm.has(ids[r])) out[pos++] = r * CONCEPT_SIZE;
    }
    if (pos !== n) out.length = pos;
    if (ctx) ctx.deadCheck(place);
    return out;
  }
  const ids = bm.toUint32Array();
  const ranks = new Uint32Array(ids.length);
  const rankMap = order.rank;
  for (let i = 0; i < ids.length; i++) {
    if (ctx && (i & 4095) === 0) ctx.deadCheck(place);
    ranks[i] = rankMap[ids[i]];
  }
  if (ctx) ctx.deadCheck(place);
  ranks.sort();
  const out = new Array(ranks.length);
  for (let i = 0; i < ranks.length; i++) {
    if (ctx && (i & 4095) === 0) ctx.deadCheck(place);
    out[i] = ranks[i] * CONCEPT_SIZE;
  }
  if (ctx) ctx.deadCheck(place);
  return out;
}

// main's hierarchy operators as the engine's (Evaluator._hier): [direction, with the set itself]
const SET_OPERATORS = {
  [ECLTokenType.DESCENDANT_OF]: ['desc', false], [ECLTokenType.DESCENDANT_OR_SELF_OF]: ['desc', true],
  [ECLTokenType.CHILD_OF]: ['children', false], [ECLTokenType.CHILD_OR_SELF_OF]: ['children', true],
  [ECLTokenType.ANCESTOR_OF]: ['anc', false], [ECLTokenType.ANCESTOR_OR_SELF_OF]: ['anc', true],
  [ECLTokenType.PARENT_OF]: ['parents', false], [ECLTokenType.PARENT_OR_SELF_OF]: ['parents', true]
};

/**
 * A hierarchy operator (or top / bottom) applied to a set of concept indexes, by the engine over
 * the file's stored sets, with the request's pauses and ECL time: the result in index order
 */
async function v2HierarchyOfSet(v, indexes, dir, self, opContext, place) {
  const ids = new Uint32Array(indexes.length);
  for (let i = 0; i < indexes.length; i++) ids[i] = v.idOf(indexes[i]);
  const of = new RoaringBitmap32(ids);
  const node = { t: 'hier', dir, self, of: { t: 'ids', ids: of.toArray() } };
  let pause = null;
  if (opContext && typeof opContext.checkAndYield === 'function') {
    pause = () => opContext.checkAndYield(place);
    if (typeof opContext.waitFor === 'function') pause.waitFor = (promise) => opContext.waitFor(promise, place);
  }
  const budget = opContext ? require('./ecl-budget').EclBudget.of(opContext) : null;
  const bm = await new Evaluator(v.store, { budget }).matAsync(node, pause);
  return v2WildcardResult(v, bm, opContext, place);
}

function v2WildcardResult(v, bm, opContext = null, place = 'ecl:wildcardResult') {
  const result = new SnomedFilterContext();
  result.descendants = bitmapToSortedIndices(v, bm, opContext, place);
  result._v2Bm = bm;
  return result;
}

/** the codes of the reference sets an expression names with ^ (a concept reference, in brackets or not) */
function namedRefsets(ast) {
  const out = new Set();
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(walk); return; }
    if (n.type === ECLNodeType.MEMBER_OF) {
      let r = n.refSet;
      while (r && r.type === ECLNodeType.SUB_EXPRESSION_CONSTRAINT && !r.operator && !(r.filters && r.filters.length)) r = r.focus;
      if (r && r.type === ECLNodeType.CONCEPT_REFERENCE && r.conceptId) out.add(String(r.conceptId));
    }
    for (const x of Object.values(n)) if (x && typeof x === 'object') walk(x);
  };
  walk(ast);
  return out;
}

async function evaluateEclNodeOrdered(store, ast, opContext) {
  const sv = servicesFor({ store }, opContext || null);
  assertSupportedByFile(ast);
  // the reference sets the expression names (^ R): their members are read first, in pieces
  for (const code of namedRefsets(ast)) {
    const rid = sv._v2.conceptId(code);
    if (rid != null) await sv._v2PreloadMembers(rid, opContext || null);
  }
  const ctx = await sv._evalECLNode(ast, opContext || null);
  if (opContext) opContext.deadCheck('sqlite-v2:main-ecl');
  if (ctx.eclWildcard && !(ctx.descendants && ctx.descendants.length)) return { bm: store.all(), order: null };
  // (the order outside the JS heap)
  const indices = sv._eclToIndexArray(ctx);
  const order = new Uint32Array(indices.length);
  const v = sv._v2;
  for (let i = 0; i < indices.length; i++) {
    if (opContext && (i & 4095) === 0) opContext.deadCheck('sqlite-v2:main-ecl');
    order[i] = v.idOf(indices[i]);
  }
  return { bm: ctx._v2Bm || new RoaringBitmap32(order), order };
}

async function evaluateEclOrdered(store, text, opContext) {
  const { ECLLexer, ECLParser } = require('../sct/ecl');
  const ast = new ECLParser(new ECLLexer(text).tokenize()).parse();
  return evaluateEclNodeOrdered(store, ast, opContext);
}

async function evaluateEcl(store, text, opContext) {
  return (await evaluateEclOrdered(store, text, opContext)).bm;
}

// ---- results kept per file, for the synchronous compiler ------------------------------------

const KEPT_RESULTS = 64; // per file; the oldest is let go first

/**
 * The results kept, every file's together (store._mainEcl holds each file's): least recently used
 * first, let go to keep their concepts within maxConcepts (tx.js sets it from eclCacheMaxConcepts;
 * 0 is no limit); a result bigger than that isn't kept (the request that evaluated it still has
 * it: withMainEcl's pins). An error counts as no concepts. About 4 bytes a concept (the order, a
 * Uint32Array, outside the JS heap) and the bitmap.
 *
 * On tx.fhir.org (2026-12) one client sent 18,905 expansions of
 * `<< 71388002 OR << 404684003 OR << 363787002` in 17 minutes, each with a new text filter: a
 * result kept is one the next request doesn't evaluate again.
 */
const DEFAULT_MAX_CONCEPTS = 2000000;
const keptResults = {
  entries: new Map(), // store uid + NUL + text -> {store, text, entry, n}
  total: 0,
  hits: 0,
  maxConcepts: DEFAULT_MAX_CONCEPTS,
  get size() { return this.entries.size; },
  key(store, text) { return store.uid + '\u0000' + text; },
  get(store, text) {
    const k = this.key(store, text);
    const e = this.entries.get(k);
    if (!e) return undefined;
    this.entries.delete(k);
    this.entries.set(k, e);
    this.hits++;
    return e.entry;
  },
  /** keep entry for text, if it fits; false if it doesn't */
  add(store, text, entry) {
    const n = entry.order ? entry.order.length : (entry.bm ? entry.bm.size : 0);
    const max = this.maxConcepts;
    if (max > 0 && n > max) return false;
    this._drop(this.key(store, text));
    const kept = store._mainEcl || (store._mainEcl = new Map());
    if (kept.size >= KEPT_RESULTS) this._drop(this.key(store, kept.keys().next().value));
    kept.set(text, entry);
    this.entries.set(this.key(store, text), { store, text, entry, n });
    this.total += n;
    for (const k of this.entries.keys()) {
      if (!(max > 0) || this.total <= max) break;
      this._drop(k);
    }
    return true;
  },
  _drop(k) {
    const e = this.entries.get(k);
    if (!e) return;
    this.entries.delete(k);
    this.total -= e.n;
    if (e.store._mainEcl && e.store._mainEcl.get(e.text) === e.entry) e.store._mainEcl.delete(e.text);
  },
  /** let go a file's (Store.close) */
  dropStore(store) {
    for (const [k, e] of this.entries) if (e.store === store) this._drop(k);
    if (store._mainEcl) store._mainEcl.clear();
  },
  /** let them all go; returns how many */
  clear() {
    const n = this.entries.size;
    for (const k of [...this.entries.keys()]) this._drop(k);
    return n;
  },
};

/**
 * A compile needs main's ECL result for `text` (or `ast`), not evaluated yet: resolve(opContext)
 * (the result) and try again (withMainEcl)
 */
class NeedsMainEcl extends Error {
  constructor(store, text, ast = null) {
    super(`main's ECL has not evaluated ${String(text).slice(0, 60)} yet`);
    this.needsMainEcl = true;
    this.key = text;
    this.resolve = (opContext = null) => resolveMainEcl(store, text, opContext, ast);
  }
}

/**
 * the result for `text`: {bm} or {err}; undefined if not evaluated. `pins`: the results one request
 * has resolved (withMainEcl), first, so that what other requests evaluate meanwhile can't push one
 * out between its resolve and its compile
 */
function mainEclResult(store, text, pins = null) {
  if (pins && pins.has(text)) return pins.get(text);
  return store._mainEcl && store._mainEcl.has(text) ? keptResults.get(store, text) || store._mainEcl.get(text) : undefined;
}

/**
 * fn() (a compile), again after each ECL it needs from main's evaluator (NeedsMainEcl) is resolved
 * into `pins` (which fn's compiler reads: mainEclResult). Each pass resolves an expression not
 * resolved before, so it ends after at most one pass per distinct fallback expression in what fn
 * compiles, however many; a NeedsMainEcl for one already pinned (no progress) is Unsupported.
 * @param {function} fn the compile
 * @param {object} opContext the request's (deadCheck between passes)
 * @param {Map} pins text -> result, kept for the request
 * @param {Error} [first] the NeedsMainEcl fn has already thrown
 */
async function withMainEcl(fn, opContext, pins, first = null) {
  let e = first;
  for (;;) {
    if (e) {
      if (!e.needsMainEcl) throw e;
      if (pins.has(e.key)) throw new Unsupported('ecl-feature', `main's ECL result for ${String(e.key).slice(0, 60)} was not used`);
      // main's evaluation is ECL time too (its pauses check it: OperationContext.deadCheck)
      const budget = require('./ecl-budget').EclBudget.of(opContext);
      if (budget) budget.begin(e.key);
      try {
        pins.set(e.key, await e.resolve(opContext));
      } finally {
        if (budget) budget.end();
      }
      if (budget) budget.check('main ECL');
      if (opContext && typeof opContext.deadCheck === 'function') opContext.deadCheck('sqlite-v2:main-ecl');
    }
    try {
      return fn();
    } catch (err) {
      if (!err) throw err;
      e = err;
    }
  }
}

/**
 * an error that stops this one request (out of time or memory, or the client went away), not a
 * verdict on the expression: cs-snomed.js filterECL passes it on as it is (too-costly, 422)
 */
function stopsRequest(err) {
  return !!err && (err.cause === 'too-costly' || err.abandoned || err.memoryAbort || err.tooCostly);
}

/**
 * evaluate `text` (or pre-parsed `ast`) with main's ECL and keep the result, or the error it throws
 * where that is a verdict on the expression (a parse error, an unknown concept, a feature main's
 * ECL doesn't have: cs-snomed.js filterECL's INVALID_ECL / UNSUPPORTED_ECL). An error that stops
 * only this request (stopsRequest) is thrown, as cs-snomed.js does, and not kept: the next request
 * evaluates the expression again
 */
async function resolveMainEcl(store, text, opContext = null, ast = null) {
  const was = mainEclResult(store, text);
  if (was !== undefined) return was;
  let entry;
  try {
    entry = ast ? await evaluateEclNodeOrdered(store, ast, opContext) : await evaluateEclOrdered(store, text, opContext);
  } catch (err) {
    if (stopsRequest(err)) throw err;
    entry = { err };
  }
  keptResults.add(store, text, entry);
  return entry;
}

module.exports = { evaluateEcl, servicesFor, mainEclResult, resolveMainEcl, withMainEcl, NeedsMainEcl, stopsRequest, keptResults, DEFAULT_MAX_CONCEPTS };
