'use strict';
// Implicit ValueSets and ConceptMaps driven by meta implicitValueSets and implicitMaps
// (README.md "implicitValueSets", "implicitMaps"), plus $translate over mapping / association rows.

const { Compiler } = require('./engine/compile');
const { ConceptMap } = require('../library/conceptmap');
const N = require('./implicit-map-names');

/**
 * The file's implicit ConceptMaps over mapping rows (meta implicitMaps base and maps): [{system,
 * key, url}], each map `{base}{key}` translating to the target system (`{base}{used}{key}` where
 * implicitMaps.used is set: OMOP's `.../ConceptMap/to-44819102`).
 */
function implicitMaps(store) {
  if (store._implicitMaps !== undefined) return store._implicitMaps;
  const im = store.implicitMapsSpec;
  const maps = im && im.maps ? im.maps.map(([system, key]) => ({ system, key, url: N.mapsUsedUrl(im, key) })) : [];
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
    // (versioned where implicitMaps.used is set, as a translation names it: OMOP; LOINC's maps are not)
    ...(factory.store.implicitMapsSpec.used !== undefined ? { version: factory.version() } : {}),
    name: N.mapsName(factory.name(), lm.key),
    title: N.mapsTitle(factory.name(), me, lm.system),
    description: N.mapsDescription(factory.name(), factory.version(), lm.system),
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
    url: N.associationUrl(factory.system(), a.relation), version: factory.version(),
    name: N.associationName(factory.name(), what), title: N.associationTitle(factory.name(), factory.system(), what), description: N.associationDescription(what),
    ...(r && r.copyright ? { copyright: r.copyright } : {}),
    status: 'active',
    sourceScopeUri: `${factory.system()}?fhir_vs`,
    targetScopeUri: `${factory.system()}?fhir_vs`,
    group: [{ source: factory.system(), target: factory.system() }]
  });
}

/** an implicitMaps.within map ({base}{key}): this system to itself over one property's mapping rows */
function buildWithinMap(factory, w) {
  const spec = factory.store.implicitMapsSpec;
  const me = factory.system();
  return new ConceptMap({
    resourceType: 'ConceptMap', internalSource: factory, withinMap: w, url: N.withinUrl(spec, w.key), version: factory.version(),
    name: N.withinName(factory.name(), w.key),
    title: N.withinTitle(factory.name(), me, w.key),
    description: N.withinDescription(factory.name(), factory.version(), w.property),
    status: 'active', group: [{ source: me, target: me }]
  });
}

/** the url of the implicitMaps.through map from one system of maps to another: {base}{from key}-{key}-{to key} */
function throughUrl(spec, from, to) {
  return N.throughUrl(spec, from.key, to.key);
}

/**
 * an implicitMaps.through map: from one system of implicitMaps.maps to another, through this
 * system's concepts (their mapping rows to each system) and the property's rows between them
 */
function buildThroughMap(factory, from, to) {
  const spec = factory.store.implicitMapsSpec;
  return new ConceptMap({
    resourceType: 'ConceptMap', internalSource: factory, throughMap: { from, to }, url: throughUrl(spec, from, to), version: factory.version(),
    name: N.throughName(factory.name(), spec, from.key, to.key),
    title: N.throughTitle(factory.name(), factory.system(), spec, from.system, to.system),
    description: N.throughDescription(factory.name(), factory.version(), spec, from.system, to.system),
    status: 'active', group: [{ source: from.system, target: to.system }]
  });
}

/** the two systems of an implicitMaps.through map between source and destSystem, or null */
function throughPair(store, source, destSystem) {
  const spec = store.implicitMapsSpec;
  if (!spec.through || source === destSystem) return null;
  const bySystem = implicitMapsBySystem(store);
  const from = bySystem.get(source), to = bySystem.get(destSystem);
  return from && to ? { from, to } : null;
}

/** whether the file has an implicit map for a translation from source into targetBase */
function hasImplicitConceptMaps(store, me, source, targetBase) {
  if (!targetBase) return false;
  const spec = store.implicitMapsSpec;
  if (source === me && targetBase === me && (spec.within || []).length) return true;
  if (throughPair(store, source, targetBase)) return true;
  const bySystem = implicitMapsBySystem(store);
  const other = source === me ? targetBase : targetBase === me && (spec.used !== undefined || !spec.forwardOnly) ? source : null;
  return other != null && bySystem.has(other);
}

/**
 * Offer the file's implicit concept maps for a translation: over mapping rows (meta implicitMaps:
 * {base}{key}) between this system and another; within this system (implicitMaps.within); between
 * two other systems through this one (implicitMaps.through)
 */
function findImplicitConceptMaps(factory, conceptMaps, source, sourceVersion, dest, code = null) {
  if (!dest) return;
  const S = factory.store;
  const me = factory.system();
  const bar = dest.indexOf('|');
  const destSystem = bar < 0 ? dest : dest.substring(0, bar);
  const spec = S.implicitMapsSpec;
  const offer = (cm) => { if (!conceptMaps.some((m) => m.url === cm.url)) conceptMaps.push(cm); };
  if (source === me && destSystem === me) {
    const id = code ? S.idOf(code) : null;
    for (const w of spec.within || []) {
      if (code && (id == null || !S.withinMaps(id, S.implicitMapProperties.get(w.property)).length)) continue;
      offer(buildWithinMap(factory, w));
    }
    return;
  }
  const pair = throughPair(S, source, destSystem);
  if (pair) {
    if (!code || S.throughMaps(pair.from.system, code, S.implicitMapProperties.get(spec.through.property), pair.to.system, true).length) {
      offer(buildThroughMap(factory, pair.from, pair.to));
    }
    return;
  }
  const bySystem = implicitMapsBySystem(S);
  if (bySystem.size === 0) return;
  const always = spec.used !== undefined;
  const other = source === me ? destSystem : destSystem === me && (always || !spec.forwardOnly) ? source : null;
  const lm = other != null ? bySystem.get(other) : undefined;
  if (!lm || conceptMaps.some((m) => m.url === lm.url)) return;
  if (code && !always) {
    if (typeof S.hasMapForCode === 'function') {
      if (!S.hasMapForCode(lm.system, code)) return;
    } else {
      const id = S.idOf(code);
      if (!S.hasMap(id, lm.system, code)) return;
    }
  }
  conceptMaps.push(buildImplicitMap(factory, lm));
}

/**
 * Look up an implicit map by URL: one of implicitMaps.maps ({base}{used}{key} where used is set), of
 * implicitMaps.within or .through, or an association (`<system>?fhir_cm=<relation>`).
 */
function findImplicitConceptMap(factory, url, version) {
  if (!url) return null;
  if (version && version !== factory.version()) return null;
  const spec = factory.store.implicitMapsSpec;
  const lm = implicitMaps(factory.store).find((m) => m.url === url);
  if (lm) return buildImplicitMap(factory, lm);
  const w = (spec.within || []).find((x) => N.withinUrl(spec, x.key) === url);
  if (w) return buildWithinMap(factory, w);
  if (spec.through && url.startsWith(spec.base)) {
    const maps = implicitMaps(factory.store);
    for (const from of maps) {
      for (const to of maps) {
        if (from.system !== to.system && throughUrl(spec, from, to) === url) return buildThroughMap(factory, from, to);
      }
    }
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
  const within = map && map.jsonObj && map.jsonObj.withinMap;
  if (within) {
    // forward only: this system's concept to this system's concepts, the target's own display
    if (reverse || coding.system !== provider.system() || (targetSystem && targetSystem !== provider.system())) return [];
    const id = S.idOf(coding.code);
    if (id == null) return [];
    return S.withinMaps(id, S.implicitMapProperties.get(within.property)).map((r) => ({
      map: map.vurl, system: provider.system(), version: provider.version(), code: r.code,
      ...(r.display ? { display: r.display } : {}), relationship: mapRelationship(r.equivalence, true)
    }));
  }
  const through = map && map.jsonObj && map.jsonObj.throughMap;
  if (through) {
    // forward only: a code of one system to the codes of another
    if (reverse || coding.system !== through.from.system || (targetSystem && targetSystem !== through.to.system)) return [];
    return S.throughMaps(through.from.system, coding.code, S.implicitMapProperties.get(S.implicitMapsSpec.through.property), through.to.system).map((r) => ({
      map: map.vurl, system: through.to.system, ...(r.version ? { version: r.version } : {}), code: r.code,
      ...(r.display ? { display: r.display } : {}), relationship: mapRelationship(r.equivalence, true)
    }));
  }
  const lm = map && map.jsonObj && map.jsonObj.loincMap;
  if (!lm) return [];
  const out = [];
  const usedMap = map.vurl;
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
  buildImplicitMap, buildAssociationMap, buildWithinMap, buildThroughMap, hasImplicitConceptMaps,
  findImplicitConceptMaps, findImplicitConceptMap, getTranslations,
};
