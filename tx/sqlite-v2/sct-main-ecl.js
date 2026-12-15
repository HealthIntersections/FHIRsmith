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

const { SnomedServices } = require('../sct/snomed-services');
const { SnomedExpressionServices } = require('../sct/expressions');
const { SnomedTextIndexes } = require('../sct/text-index');
const { KIND } = require('./store');
const { RoaringBitmap32 } = require('roaring-js');
const { Unsupported } = require('./engine/evaluate');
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
    this.idByCode = new Map();
    this.rels = [];             // relationship records; index = (position + 1) * REL_SIZE
    this.relKey = new Map();
    this.desc = new Map();      // designation_id -> record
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
      const rids = S.refsetIds();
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

  /** concept row and its facts, read once per request */
  facts(id) {
    let f = this.rows.get(id);
    if (f) return f;
    const S = this.store;
    const row = S.conceptRows([id]).get(id);
    if (!row) throw new Error(`sqlite-v2 adapter: no concept ${id}`);
    const links = S.linksFrom([id], null, false);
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
      const id = v.idOf(index);
      const f = v.facts(id);
      const prim = v.defStatusProp && f.links.some((l) => l.p === v.defStatusProp.id && v.code(l.t) === PRIMITIVE);
      return {
        index, identity: BigInt(f.row.code),
        flags: (f.row.active ? 0 : 1) | (prim ? 0x10 : 0),
        parents: self.getParent(index),
        descriptions: self.getDescriptions(index),
        inbounds: self.getInbounds(index),
        outbounds: self.getOutbounds(index),
        effectiveTime: v.effectiveTime(f.lits),
        refsets: self.getRefsets(index)
      };
    },
    getConceptId(index) { return BigInt(v.code(v.idOf(index))); },
    getIdentity(index) { return BigInt(v.code(v.idOf(index))); },
    getParent(index) {
      const id = v.idOf(index);
      // as main: 0 when there are none (callers read 0 as "no parents")
      const ps = v.facts(id).links.filter((l) => v.isAProp && l.p === v.isAProp.id && l.active).map((l) => v.idx(l.t));
      return ps.length ? v.h.value(ps) : 0;
    },
    getDescriptions(index) {
      const id = v.idOf(index);
      return v.h.lazy(() => S.designationIdsOf(id).map((d) => d * DESC_SIZE));
    },
    getOutbounds(index) {
      const id = v.idOf(index);
      return v.h.lazy(() => v.facts(id).links.filter((l) => v.attrProps.has(l.p)).map((l) => v.relIndex(id, l.p, l.g || 0, l.t, l.active ? 1 : 0)));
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
    const md = S.moduleDependencies;
    list = ids.sort((a, b) => a - b).map((rid) => {
      const def = defs.get(rid);
      const names = def ? def.names : [];
      const types = def ? def.types : [];
      const code = v.code(rid);
      return {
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
    let rows = S.refsetMemberRows(rid, null, { raw: true, conceptsOnly: true });
    if (!rows.length && !(rel && rel.subjectKind === 'item')) {
      const bm = S.loadSets(KIND.refset, 0, [rid]).get(rid);
      rows = bm ? bm.toArray().map((c) => ({ concept_id: c, f: [] })) : [];
    }
    // Batch-resolve any node ids in non-concept, non-integer columns once
    const nodeIds = new Set();
    for (const r of rows) {
      const fields = r.f || [];
      for (let i = 0; i < fields.length; i++) {
        if (types[i] !== 'c' && types[i] !== 'i' && typeof fields[i] === 'number') nodeIds.add(fields[i]);
      }
    }
    const nodeCodes = nodeIds.size ? S.codesOfNodes([...nodeIds]) : null;
    const out = [];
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
    out.sort((a, b) => a.ref - b.ref); // stable: rows for one concept stay in RF2 order
    return out;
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
  return { index, mem };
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
    const ctx = oc || v.opContext;
    if (ctx) ctx.deadCheck('ecl:enumerateAllConcepts');
    const ids = store.all().toArray();
    const out = new Array(ids.length);
    for (let i = 0; i < ids.length; i++) {
      if (ctx && (i & 4095) === 0) ctx.deadCheck('ecl:enumerateAllConcepts');
      out[i] = v.idx(ids[i]);
    }
    if (ctx) ctx.deadCheck('ecl:enumerateAllConcepts');
    if (v.order) out.sort((a, b) => a - b);
    return out;
  };
  // SQLite-backed fallback loops do per-concept DB reads; check yield every 32 iterations
  sv._eclYieldStride = 32;
  sv._v2 = v;
  sv.activeConceptCount = () => store.active().size;
  // read when first used
  lazyField(sv, ['identifiersByConcept', 'conceptsByIdentifier', 'identifierModules'], () => loadIdentifiers(sv, v));
  lazyField(sv, ['concreteValues'], () => loadConcreteValues(sv, v));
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

/** main's #loadIdentifiers, from the identifier rows (the module is the concept's) */
function loadIdentifiers(sv, v) {
  sv.identifiersByConcept = new Map();
  sv.conceptsByIdentifier = new Map();
  sv.identifierModules = new Map();
  const S = v.store;
  const rows = S.allAlternateIds();
  for (let i = 0; i < rows.length; i++) {
    if (v.opContext && (i & 4095) === 0) v.opContext.deadCheck('sqlite-v2:main-ecl:identifiers');
    const r = rows[i];
    const conceptId = v.code(r.concept_id);
    const scheme = v.code(r.scheme_id);
    const modIdx = sv.concepts.getModuleId(v.idx(r.concept_id));
    const module = modIdx ? String(sv.concepts.getConceptId(modIdx)) : '';
    const entry = { scheme, module, code: r.identifier };
    if (!sv.identifiersByConcept.has(conceptId)) sv.identifiersByConcept.set(conceptId, []);
    sv.identifiersByConcept.get(conceptId).push(entry);
    const key = scheme + '|' + r.identifier;
    if (!sv.conceptsByIdentifier.has(key)) sv.conceptsByIdentifier.set(key, []);
    sv.conceptsByIdentifier.get(key).push(conceptId);
    if (!sv.identifierModules.has(module)) sv.identifierModules.set(module, new Set());
    sv.identifierModules.get(module).add(scheme);
  }
}

/** main's #loadConcreteValues, from the concept literals of attribute properties */
function loadConcreteValues(sv, v) {
  sv.concreteValues = new Map();
  const S = v.store;
  if (!v.literalAttrProps.size) return;
  const pids = [...v.literalAttrProps.keys()];
  const rows = S.literalRows(pids);
  for (let i = 0; i < rows.length; i++) {
    if (v.opContext && (i & 4095) === 0) v.opContext.deadCheck('sqlite-v2:main-ecl:concreteValues');
    const r = rows[i];
    const type = v.conceptId(v.literalAttrProps.get(r.property_id));
    if (!type) continue;
    let value;
    if (typeof r.value === 'number') value = { kind: 'number', value: r.value, decimal: !Number.isInteger(r.value) };
    else if (/^#-?\d+(\.\d+)?$/.test(String(r.value))) value = { kind: 'number', value: Number(String(r.value).substring(1)), decimal: String(r.value).includes('.') };
    else if (/^(true|false)$/i.test(String(r.value))) value = { kind: 'boolean', value: String(r.value).toLowerCase() === 'true' };
    else value = { kind: 'string', value: String(r.value).replace(/^"(.*)"$/, '$1') };
    const src = v.idx(r.concept_id);
    const list = sv.concreteValues.get(src) || [];
    list.push({ relType: v.idx(type), group: r.group_id || 0, concrete: value });
    sv.concreteValues.set(src, list);
  }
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

async function evaluateEclNodeOrdered(store, ast, opContext) {
  const sv = servicesFor({ store }, opContext || null);
  assertSupportedByFile(ast);
  const ctx = await sv._evalECLNode(ast, opContext || null);
  if (opContext) opContext.deadCheck('sqlite-v2:main-ecl');
  if (ctx.eclWildcard && !(ctx.descendants && ctx.descendants.length)) return { bm: store.all(), order: null };
  // (the order outside the JS heap)
  const order = Uint32Array.from(sv._eclToIndexArray(ctx), (i) => sv._v2.idOf(i));
  return { bm: new RoaringBitmap32(order), order };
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
      pins.set(e.key, await e.resolve(opContext));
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

module.exports = { evaluateEcl, mainEclResult, resolveMainEcl, withMainEcl, NeedsMainEcl, stopsRequest, keptResults, DEFAULT_MAX_CONCEPTS };
