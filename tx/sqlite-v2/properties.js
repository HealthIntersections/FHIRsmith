'use strict';
// Property reporting, formatting, ranking, and sort keys for sqlite-v2 providers (README.md
// "Properties", "$lookup order", "Expansions"). Pure helpers parameterized by store/provider so
// provider.js stays focused on lifecycle, concept handles, filters, and selection orchestration.

const { pidsOf } = require('./engine/compile');
const { cmpCodeNumber, cmpBinary, sortG } = require('./text-index');
const { settings } = require('./settings');

/** two sort keys (linkKey, literalKey) compared element by element */
function cmpKeys(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i], y = b[i];
    if (x === y) continue;
    if (typeof x === 'number' && typeof y === 'number') return x - y;
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const r = typeof x === 'object' ? x.cmp(y) : cmpBinary(String(x), String(y));
    if (r) return r;
  }
  return 0;
}

/** the names a catalog row may be asked for by, lower-case */
function propertyNames(d) {
  if (!d._names) d._names = [...new Set([d.name, ...d.alsoAskedAs].map((n) => n.toLowerCase()))];
  return d._names;
}

/**
 * Whether a request's property list reports a catalog row (README.md "Which rows are reported"):
 * never an internal, record or language row; $lookup: with no list the rows with lookup default,
 * else the rows named (fhir_code, code or an also_asked_as name, ASCII case-insensitive), and
 * with * every row with lookup default or named; expansions (forExpansion): the rows named or *
 * with expansion asked or always, and every always row.
 */
function reportsDef(d, props, forExpansion = false) {
  if (d.internal || d.shape === 'record' || d.role === 'language') return false;
  if (forExpansion) {
    if (d.expansion === 'never') return false;
    if (d.expansion === 'always') return true;
    if (!props || !props.length) return false;
    return props.some((p) => p === '*' || propertyNames(d).includes(String(p).toLowerCase()));
  }
  if (d.lookup === 'never') return false;
  if (!props || props.length === 0) return d.lookup === 'default';
  return props.some((p) => {
    if (p === '*') return true;
    const low = String(p).toLowerCase();
    return propertyNames(d).includes(low)
      || (d.shape === 'mapping' && low.endsWith('.details') && propertyNames(d).includes(low.slice(0, -8)));
  });
}

/**
 * A literal value in the form of its property's fhir_type: code, string, integer, decimal,
 * boolean, dateTime (an 8-digit date written YYYY-MM-DD); date as dateTime (a concept property
 * has no date value: OMOP's valid-start-date, as cs-omop.js reports it).
 */
function literalValue(d, value) {
  switch (d.type) {
    case 'code': return { valueCode: String(value) };
    case 'integer': return { valueInteger: Math.round(Number(value)) };
    case 'decimal': return { valueDecimal: Number(value) };
    case 'boolean': return { valueBoolean: value === 1 || value === true || value === '1' || value === 'true' };
    case 'date':
    case 'dateTime': {
      const t = String(value);
      return { valueDateTime: /^\d{8}$/.test(t) ? t.substring(0, 4) + '-' + t.substring(4, 6) + '-' + t.substring(6, 8) : t };
    }
    default: return { valueString: String(value) };
  }
}

/**
 * What a property is called (the code-display part): property.display, else the display of the
 * concept of the file whose code is the property's code (a SNOMED CT attribute), else its code.
 */
function propertyDisplay(store, d) {
  if (d.display) return d.display;
  if (d._conceptDisplay === undefined) {
    const id = d.conceptId != null ? d.conceptId : store.idOf(d.code);
    const row = id != null ? store.conceptRows([id]).get(id) : null;
    d._conceptDisplay = row && row.display ? row.display : null;
  }
  return d._conceptDisplay || d.code;
}

/**
 * Emit a property's value in the form and with the parts property.presentation names, or a
 * boolean when true_value is set. Delegates literal typing through provider._literalValue so
 * grammar subclasses (snomed.js) can customize concrete value types.
 */
function addReported(provider, params, d, value, display, isLiteral = false) {
  const pr = d.presentation;
  if (d.trueValue != null) {
    params.push({ name: 'property', part: [{ name: 'code', valueCode: d.name }, { name: 'value', valueBoolean: String(value) === d.trueValue }] });
    return;
  }
  const node = !isLiteral && (d.kind === 'concept' || d.shape === 'link' || d.shape === 'both');
  const form = pr && pr.value ? pr.value : null;
  const v = form === 'display' ? { valueString: display || String(value) } : form === 'string' ? { valueString: String(value) }
    : form === 'coding' ? { valueCoding: { system: provider.system(), code: String(value), ...(display ? { display } : {}) } }
      : form === 'code' || node ? { valueCode: String(value) } : provider._literalValue(d, value);
  const parts = [{ name: 'code', valueCode: d.name }, { name: 'value', ...v }];
  for (const p of (pr && pr.parts) || []) {
    if (p === 'description' && display) parts.push({ name: 'description', valueString: display });
    else if (p === 'code-display') parts.push({ name: 'code-display', valueString: propertyDisplay(provider.store, d) });
    else if (p === 'partCode') parts.push({ name: 'partCode', valueCode: String(value) });
  }
  params.push({ name: 'property', part: parts });
}

/**
 * A link's sort key by meta order.links, ending with property id, group, target code, target id
 * (for an inverse link the other end, l.other, is the subject of the link it reverses).
 */
function linkKey(store, d, l, code) {
  const key = [];
  for (const w of store.orderWords('links')) {
    switch (w) {
      case 'property-id': key.push(d.id); break;
      case 'property': key.push(d.name); break;
      case 'group': key.push(l.g || 0); break;
      // an inverse link takes the seq of the link it reverses; inverse links of one seq keep the
      // stored order of the links by target (ix_in: seq, then subject), as they are read
      case 'stored': key.push(l.q ?? 0); if (d.reverses) key.push(l.other); break;
      case 'code': key.push(code); break;
      case 'code-number': key.push({ v: code, cmp(o) { return cmpCodeNumber(this.v, o.v); } }); break;
      default: break;
    }
  }
  key.push(d.id, l.g || 0, code, l.other);
  return key;
}

/** A literal's sort key by meta order.literals, ending with property id, group, value. */
function literalKey(store, d, r) {
  const val = typeof r.v === 'number' ? r.v : String(r.v);
  const key = [];
  for (const w of store.orderWords('literals')) {
    switch (w) {
      case 'property-id': key.push(d.id); break;
      case 'property': key.push(d.name); break;
      case 'group': key.push(r.g || 0); break;
      case 'stored': key.push(r.q ?? 0); break;
      case 'value': key.push(val); break;
      default: break;
    }
  }
  key.push(d.id, r.g || 0, val);
  return key;
}

/** property row -> its lookup rank for this concept (unranked rows after every ranked one) */
function lookupRanks(store, lits) {
  const over = new Map();
  if (store.compat.lookupRankWhenConceptHas.length) {
    const present = new Set(lits.map((r) => r.p));
    for (const e of store.compat.lookupRankWhenConceptHas) {
      const when = store.catalog.get(e.when);
      if (when && present.has(when.id)) over.set(e.property, e.rank);
    }
  }
  return (d) => (over.has(d.code) ? over.get(d.code) : d.lookupRank != null ? d.lookupRank : Infinity);
}

/**
 * Every value a $lookup (or an expansion row: forExpansion) reports for a concept, in the order
 * of README.md "$lookup order": property.lookup_rank (compatibility.lookupRankWhenConceptHas may
 * change it), then links, literals, identifiers, mappings, item-use values, readings, then meta
 * order.links / order.literals, then the reported name and the value as binary text.
 * @returns {Array<{d, rank, kind, key: Array, name, text, emit: function(params)}>}
 */
function collectPropertyValues(provider, c, props, forExpansion) {
  const g = collectPropertyValuesG(provider, c, props, forExpansion);
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

/**
 * collectPropertyValues with a bare yield (a pause point) every settings.lookupChunk values: reading the
 * links to the concept and their targets' rows, and sorting (sortG). For $lookup (provider
 * _extendLookup), which runs it with the request's pauses: LOINC's LP248770-2 has 31,000
 * children, and its $lookup held tx.fhir.org's event loop for 0.3-4 s.
 */
function* collectPropertyValuesG(provider, c, props, forExpansion) {
  const S = provider.store;
  const st = provider._stats();
  const rows = [...S.catalog.values()].filter((d) => reportsDef(d, props, forExpansion));
  if (!rows.length) return [];
  const out = [];
  const litRows = new Map(rows.filter((d) => d.shape === 'literal' || d.shape === 'both').map((d) => [d.id, d]));
  const needLits = litRows.size > 0 || S.compat.lookupRankWhenConceptHas.length > 0;
  const lits = needLits ? S.literalsOf([c.id], true, st) : [];
  const rankOf = lookupRanks(S, lits);
  // a code read through a scheme's identifier reports the scheme's alias_literals instead of the
  // concept's stored values of those properties (README.md "Alternate codes")
  const aliasLits = (c.alias && c.alias.scheme && c.alias.scheme.aliasLiterals) || null;
  const overridden = (d) => !!aliasLits && Object.prototype.hasOwnProperty.call(aliasLits, d.name);
  const add = (d, kind, key, text, emit) => { if (!overridden(d)) out.push({ d, rank: rankOf(d), kind, key, name: d.name, text: String(text), emit }); };
  if (aliasLits) {
    for (const d of rows.filter(overridden)) {
      const v = aliasLits[d.name].split('{code}').join(c.alias.conceptCode);
      out.push({ d, rank: rankOf(d), kind: 1, key: literalKey(S, d, { v, g: 0 }), name: d.name, text: v, emit: (params) => addReported(provider, params, d, v, null) });
    }
  }
  // links (link, both, union rows) and inverse links, with their targets' rows
  const linkRows = rows.filter((d) => ['link', 'both', 'union'].includes(d.shape) && !d.reverses);
  const byPid = new Map();
  for (const d of linkRows) for (const pid of pidsOf(d)) { if (!byPid.has(pid)) byPid.set(pid, []); byPid.get(pid).push(d); }
  const links = byPid.size ? S.linksFrom([c.id], new Set(byPid.keys()), true, st).map((l) => ({ ...l, other: l.t })) : [];
  const inverseRows = rows.filter((d) => d.reverses);
  const inverse = [];
  for (const d of inverseRows) {
    for (const l of yield* S.linksToOfG(c.id, d.reverses.map((r) => r.id), st)) inverse.push({ d, l: { ...l, other: l.s } });
  }
  const targetIds = [...new Set([...links.map((l) => l.other), ...inverse.map((x) => x.l.other)])];
  const chunk = settings.lookupChunk;
  const targets = new Map();
  for (let i = 0; i < targetIds.length; i += chunk) {
    if (i > 0) yield;
    for (const [id, row] of S.conceptRows(targetIds.slice(i, i + chunk), st)) targets.set(id, row);
  }
  yield;
  const linkEntries = [];
  const pushLink = (d, l) => {
    const t = targets.get(l.other);
    if (!t) return;
    linkEntries.push({ d, t, rank: rankOf(d), key: linkKey(S, d, l, t.code) });
  };
  for (const l of links) for (const d of byPid.get(l.p) || []) pushLink(d, l);
  for (let i = 0; i < inverse.length; i++) {
    if (i > 0 && i % chunk === 0) yield;
    pushLink(inverse[i].d, inverse[i].l);
  }
  const sortedLinks = yield* sortG(linkEntries, (a, b) => (a.rank - b.rank) || cmpKeys(a.key, b.key) || cmpBinary(a.d.name, b.d.name) || cmpBinary(a.t.code, b.t.code));
  const seen = new Set();
  let n = 0;
  for (const { d, t, key } of sortedLinks) {
    if (++n % chunk === 0) yield;
    // a property lists a target once, keeping the earliest link in `order.links`
    const k = d.id + '|' + t.code;
    if (seen.has(k)) continue;
    seen.add(k);
    add(d, 0, key, t.code, (params) => addReported(provider, params, d, t.code, t.display));
  }
  // literals (literal and both rows)
  if (litRows.size) {
    for (const r of lits) {
      const d = litRows.get(r.p);
      if (!d) continue;
      const labels = S.valueLabels(d);
      const label = labels ? labels[r.v] : undefined;
      add(d, 1, literalKey(S, d, r), r.v, (params) => addReported(provider, params, d, r.v, label, true));
    }
  }
  // identifiers of the concept (identifier rows)
  const idRows = rows.filter((d) => d.shape === 'identifier');
  if (idRows.length) {
    for (const r of S.identifiersOf(c.id, idRows)) {
      const d = S.propsById.get(r.p);
      add(d, 2, [d.name, r.v], r.v, (params) => params.push({
        name: 'property',
        part: [{ name: 'code', valueCode: d.name },
          { name: 'value', ...(d.valueSystem ? { valueCoding: { system: d.valueSystem, code: r.v } } : { valueCode: r.v }) }]
      }));
    }
  }
  // mappings (mapping rows: README.md "The three shapes without rows of their own")
  const mapRows = rows.filter((d) => d.shape === 'mapping');
  if (mapRows.length) {
    for (const m of S.mappingsOf(c.id, mapRows.map((d) => d.id))) {
      const d = S.propsById.get(m.property_id);
      const parts = (d.presentation && d.presentation.parts) || [];
      const coding = { system: m.system };
      if (m.version && parts.includes('version')) coding.version = m.version;
      coding.code = m.code;
      if (m.display) coding.display = m.display;
      const sub = parts.includes('equivalence') ? [{ name: 'subproperty', part: [{ name: 'code', valueCode: 'equivalence' }, { name: 'value', valueCode: m.equivalence }] }] : [];
      add(d, 3, [m.system, m.code], m.code, (params) => params.push({ name: 'property', part: [{ name: 'code', valueCode: d.name }, { name: 'value', valueCoding: coding }, ...sub] }));
    }
  }
  // item-use values: the active items of the use that names the row
  for (const d of rows.filter((x) => x.shape === 'item-use')) {
    const items = S.designationRows([c.id], st, { onlyUse: d.use.id }).get(c.id) || [];
    for (const it of items) {
      if (!it.active) continue;
      add(d, 4, [it.rank ?? Infinity, it.id], it.term, (params) => provider._addStringProperty(params, 'property', d.name, it.term, it.language));
    }
  }
  // readings (README.md "Concept status"): true when the concept has the meaning, no value otherwise
  for (const d of rows.filter((x) => x.shape === 'reading')) {
    const has = d.code === 'inactive' ? !c.row.active : !!(S.statusSet(d.code, st) || { has: () => false }).has(c.id);
    if (has) add(d, 5, [], 'true', (params) => params.push({ name: 'property', part: [{ name: 'code', valueCode: d.name }, { name: 'value', valueBoolean: true }] }));
  }
  return yield* sortG(out, (a, b) => (a.rank - b.rank) || (a.kind - b.kind) || cmpKeys(a.key, b.key) || cmpBinary(a.name, b.name) || cmpBinary(a.text, b.text));
}

/**
 * notSelectable where the file reads it (conceptStatus) without a reading-shape row to place it:
 * after the properties, when the concept is notSelectable or * or notSelectable is asked for.
 */
function appendNotSelectable(provider, c, props, params) {
  const S = provider.store;
  const set = S.statusSet('notSelectable', provider._stats());
  if (!set || [...S.catalog.values()].some((d) => d.shape === 'reading' && d.code === 'notSelectable')) return;
  const asked = (props || []).some((p) => p === '*' || String(p).toLowerCase() === 'notselectable');
  if (set.has(c.id) || asked) params.push({ name: 'property', part: [{ name: 'code', valueCode: 'notSelectable' }, { name: 'value', valueBoolean: set.has(c.id) }] });
}

/**
 * compatibility.typedDesignationsInLookup: when $lookup lists designations, each item that has a
 * use once more as a designation with parts code (the use's code), value, language (else en), in
 * item id order.
 */
function typedDesignations(provider, c, props, params) {
  if (!provider._hasProp(props, 'designation', true)) return;
  const items = provider.store.designationRows([c.id], provider._stats()).get(c.id) || [];
  for (const d of items) {
    if (!d.use) continue;
    params.push({
      name: 'designation',
      part: [{ name: 'code', valueCode: d.use.code }, { name: 'value', valueString: d.term }, { name: 'language', valueCode: d.language || 'en' }]
    });
  }
}

/**
 * Format properties of a concept for an expansion row (ValueSet contains.property): named in
 * request order, or * by expansion_rank then the $lookup order, plus every `always` row.
 */
function formatExpansionProperties(provider, c, wanted) {
  let vals = collectPropertyValues(provider, c, wanted || [], true);
  const star = (wanted || []).includes('*');
  const pos = (v) => {
    if (star) return v.d.expansionRank != null ? v.d.expansionRank : Infinity;
    const names = propertyNames(v.d);
    const i = (wanted || []).findIndex((n) => names.includes(String(n).toLowerCase()));
    return i < 0 ? Infinity : i;
  };
  vals = vals.map((v, i) => ({ v, i, p: pos(v) })).sort((a, b) => (a.p - b.p) || (a.i - b.i)).map((x) => x.v);
  const params = [];
  for (const v of vals) v.emit(params);
  const out = [];
  for (const p of params) {
    const code = p.part.find((x) => x.name === 'code');
    const value = p.part.find((x) => x.name === 'value');
    if (!code || !value) continue;
    const vk = Object.keys(value).find((k) => k.startsWith('value'));
    out.push({ code: code.valueCode, [vk]: value[vk] });
  }
  return out;
}

/**
 * The property definitions a file declares in expansions (data built at load): each reportable row
 * with a uri; none where compatibility.expansionDeclaresProperties is false.
 */
function propertyDefinitionsFor(store) {
  if (!store.compat.expansionDeclaresProperties) return null;
  const defs = [];
  const seen = new Set();
  for (const d of store.catalog.values()) {
    if (d.internal || d.shape === 'record' || d.role === 'language' || !d.uri || seen.has(d.name)) continue;
    if (d.lookup === 'never' && d.expansion === 'never') continue;
    seen.add(d.name);
    defs.push({ code: d.name, uri: d.uri, type: d.shape === 'link' || d.shape === 'union' ? 'code' : d.type });
  }
  return defs;
}

module.exports = {
  cmpKeys, propertyNames, reportsDef, literalValue, propertyDisplay, addReported,
  linkKey, literalKey, lookupRanks, collectPropertyValues, collectPropertyValuesG, appendNotSelectable,
  typedDesignations, formatExpansionProperties, propertyDefinitionsFor,
};
