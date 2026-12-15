'use strict';
// Implicit ValueSets and ConceptMaps driven by meta implicitValueSets and implicitMaps
// (README.md "implicitValueSets", "implicitMaps"), plus $translate over mapping / association rows.

const { Compiler } = require('./engine/compile');
const { ConceptMap } = require('../library/conceptmap');

/**
 * The file's implicit ConceptMaps over mapping rows (meta implicitMaps base and maps): [{system,
 * key, url}], each map `{base}{key}` translating to the target system.
 */
function implicitMaps(store) {
  if (store._implicitMaps !== undefined) return store._implicitMaps;
  const im = store.implicitMapsSpec;
  const maps = im && im.maps ? im.maps.map(([system, key]) => ({ system, key, url: im.base + key })) : [];
  store._implicitMaps = maps;
  return maps;
}

/** Map from other system URI -> {system, key, url} for O(1) lookup */
function implicitMapsBySystem(store) {
  if (store._implicitMapsBySystem !== undefined) return store._implicitMapsBySystem;
  const bySystem = new Map();
  for (const m of implicitMaps(store)) {
    if (!bySystem.has(m.system)) bySystem.set(m.system, m);
  }
  store._implicitMapsBySystem = bySystem;
  return bySystem;
}

/** R4 equivalence from the file's side -> R5 relationship from the translated code's side */
function mapRelationship(equivalence, fromFile) {
  switch (equivalence) {
    case 'equivalent': case 'equal': return 'equivalent';
    case 'narrower': return fromFile ? 'source-is-broader-than-target' : 'source-is-narrower-than-target';
    case 'wider': return fromFile ? 'source-is-narrower-than-target' : 'source-is-broader-than-target';
    default: return 'related-to';
  }
}

/** substitute {v}, {v_} ({v} with each - written _), {display}, {version} in every string of a JSON value */
function substitute(x, vars) {
  if (typeof x === 'string') return x.replace(/\{(v_|v|display|version)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  if (Array.isArray(x)) return x.map((y) => substitute(y, vars));
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, substitute(y, vars)]));
  return x;
}

/** precompile template regexes & display checks once at factory load */
function compileTemplates(templates) {
  return templates.map((t) => (t.grammar !== undefined ? t : {
    ...t,
    _vRe: t.v !== undefined ? new RegExp(t.v) : null,
    _needsDisplay: /\{display\}/.test(JSON.stringify(t)),
  }));
}

/** the value set a template makes of url; undefined: the template does not match */
function templateValueSet(factory, t, url) {
  const i = t.url.indexOf('{v}');
  let v = '';
  if (i < 0) {
    if (url !== t.url) return undefined;
  } else {
    const head = t.url.substring(0, i), tail = t.url.substring(i + 3);
    if (!(url.startsWith(head) && url.endsWith(tail) && url.length >= head.length + tail.length)) return undefined;
    v = url.substring(head.length, url.length - tail.length);
  }
  const vRe = t._vRe !== undefined ? t._vRe : (t.v !== undefined ? new RegExp(t.v) : null);
  if (vRe && !vRe.test(v)) return undefined;
  const needsDisplay = t._needsDisplay !== undefined ? t._needsDisplay : /\{display\}/.test(JSON.stringify(t));
  let row = null;
  if (t.mustBeCode || t.enumerate || needsDisplay) {
    const id = factory.store.idOf(v);
    if (id == null) {
      if (t.mustBeCode) return undefined;
    } else row = factory.store.conceptRows([id]).get(id);
  }
  const vars = { v, v_: v.replace(/-/g, '_'), display: row ? row.display : null, version: factory.version() };
  const vs = { resourceType: 'ValueSet', url, version: factory.version(), status: 'active' };
  for (const k of ['name', 'title', 'description']) if (t[k] !== undefined) vs[k] = substitute(t[k], vars);
  vs.date = new Date().toISOString();
  vs.experimental = false;
  let include;
  if (t.enumerate) {
    // the concepts one filter selects, in the filter's order, listed
    const f = substitute(t.enumerate, vars);
    const c = new Compiler({ store: factory.store, grammar: factory.grammarRules }, { listOrder: true });
    const node = c.filter(f.property, f.op, f.value);
    const ids = factory.engine.ordered(node);
    const rows = factory.store.conceptRows(ids);
    include = { system: factory.system(), concept: ids.map((id) => ({ code: rows.get(id).code })) };
  } else {
    include = { system: factory.system(), ...substitute(t.include, vars) };
  }
  vs.compose = { include: [include] };
  return vs;
}

function buildImplicitMap(factory, lm) {
  const me = factory.system();
  const groups = [{ source: me, target: lm.system }];
  if (lm.system !== me && !factory.store.implicitMapsSpec.forwardOnly) groups.push({ source: lm.system, target: me });
  return new ConceptMap({
    resourceType: 'ConceptMap', internalSource: factory, loincMap: lm, url: lm.url,
    name: `${factory.name()} ${lm.key} Concept Map`,
    description: `The mappings between ${factory.name()} ${factory.version()} and ${lm.system}, as published by ${factory.name()}`,
    status: 'active', group: groups
  });
}

/** the map of an association relation (implicitMaps.associations), named by the relation's concept */
function buildAssociationMap(factory, a) {
  const id = factory.store.idOf(a.relation);
  const row = id != null ? factory.store.conceptRows([id]).get(id) : null;
  const what = row && row.display ? row.display : a.relation;
  const r = factory._resource();
  return new ConceptMap({
    resourceType: 'ConceptMap', internalSource: factory, association: a, id: a.relation,
    url: `${factory.system()}?fhir_cm=${a.relation}`, version: factory.version(),
    name: `${factory.name()} ${what} Concept Map`, description: `The concept map implicitly defined by ${what}`,
    ...(r && r.copyright ? { copyright: r.copyright } : {}),
    status: 'active',
    sourceScopeUri: `${factory.system()}?fhir_vs`,
    targetScopeUri: `${factory.system()}?fhir_vs`,
    group: [{ source: factory.system(), target: factory.system() }]
  });
}

/**
 * Offer the file's implicit concept maps over mapping rows (meta implicitMaps: {base}{key}) for
 * a translation between this system and another.
 */
function findImplicitConceptMaps(factory, conceptMaps, source, sourceVersion, dest, code = null) {
  const bySystem = implicitMapsBySystem(factory.store);
  if (bySystem.size === 0 || !dest) return;
  const me = factory.system();
  const bar = dest.indexOf('|');
  const destSystem = bar < 0 ? dest : dest.substring(0, bar);
  const spec = factory.store.implicitMapsSpec;
  const always = spec.used !== undefined;
  const other = source === me ? destSystem : destSystem === me && (always || !spec.forwardOnly) ? source : null;
  const lm = other != null ? bySystem.get(other) : undefined;
  if (!lm || conceptMaps.some((m) => m.url === lm.url)) return;
  if (code && !always) {
    if (typeof factory.store.hasMapForCode === 'function') {
      if (!factory.store.hasMapForCode(lm.system, code)) return;
    } else {
      const id = factory.store.idOf(code);
      if (!factory.store.hasMap(id, lm.system, code)) return;
    }
  }
  conceptMaps.push(buildImplicitMap(factory, lm));
}

/** Look up an implicit map by URL: one of implicitMaps.maps (unless implicitMaps.used is set), or an association (`<system>?fhir_cm=<relation>`). */
function findImplicitConceptMap(factory, url, version) {
  if (!url) return null;
  if (version && version !== factory.version()) return null;
  if (factory.store.implicitMapsSpec.used === undefined) {
    const lm = implicitMaps(factory.store).find((m) => m.url === url);
    if (lm) return buildImplicitMap(factory, lm);
  }
  const prefix = factory.system() + '?fhir_cm=';
  if (url.startsWith(prefix)) {
    const a = (factory.store.implicitMapsSpec.associations || []).find((x) => x.relation === url.substring(prefix.length));
    if (a) return buildAssociationMap(factory, a);
  }
  return null;
}

/**
 * $translate over an implicit map: mapping rows (both ways unless forwardOnly) or an association
 * relation (active record rows, forward only).
 */
function getTranslations(provider, map, coding, target, reverse) {
  const S = provider.store;
  const targetSystem = target ? target.split('|')[0] : null;
  const assoc = map && map.jsonObj && map.jsonObj.association;
  if (assoc) {
    if (reverse || (targetSystem && targetSystem !== provider.system())) return [];
    const rel = S.relations.get(S.idOf(assoc.relation));
    const src = S.idOf(provider.normaliseCode(coding.code));
    if (!rel || src == null) return [];
    const ids = S.recordTargets(rel.id, src);
    const rows = S.conceptRows(ids);
    return ids.filter((id) => rows.get(id)).map((id) => ({
      map: map.vurl, code: rows.get(id).code, system: provider.system(), version: provider.version(),
      display: rows.get(id).display, relationship: assoc.relationship,
      ...(assoc.equivalence ? { equivalence: assoc.equivalence } : {})
    }));
  }
  const lm = map && map.jsonObj && map.jsonObj.loincMap;
  if (!lm) return [];
  const out = [];
  const usedMap = S.implicitMapsSpec.used !== undefined ? `${S.implicitMapsSpec.base}${S.implicitMapsSpec.used}${lm.key}|${provider.version()}` : map.vurl;
  if (coding.system === provider.system() && (!targetSystem || targetSystem === lm.system)) {
    const id = S.idOf(coding.code);
    if (id == null) return [];
    const sourceDisplay = S.compat.translationDisplayIsSourceDisplay ? ((S.conceptRows([id]).get(id) || {}).display || null) : null;
    for (const r of S.externalMaps(id, lm.system)) {
      const t = { map: usedMap, system: lm.system, code: r.code, relationship: mapRelationship(r.equivalence, true) };
      if (r.version) t.version = r.version;
      const display = S.compat.translationDisplayIsSourceDisplay ? sourceDisplay : r.display;
      if (display) t.display = display;
      out.push(t);
    }
  } else if (!S.implicitMapsSpec.forwardOnly && coding.system === lm.system && (!targetSystem || targetSystem === provider.system())) {
    for (const r of S.mapsTo(lm.system, coding.code)) {
      const display = S.compat.translationDisplayIsSourceDisplay ? r.source_display : r.display;
      out.push({ map: usedMap, system: provider.system(), version: provider.version(), code: r.code, display, relationship: mapRelationship(r.equivalence, false) });
    }
  }
  return out;
}

module.exports = {
  implicitMaps, implicitMapsBySystem, mapRelationship, substitute, compileTemplates, templateValueSet,
  buildImplicitMap, buildAssociationMap, findImplicitConceptMaps, findImplicitConceptMap, getTranslations,
};
