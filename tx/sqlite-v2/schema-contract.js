'use strict';
// Shared schema contract & catalog/use/filter/status validation for sqlite-v2 terminology files
// (tx/sqlite-v2/README.md). One single source of truth used by both the reader (store.js) and the
// builder / verifier (tx/importers/sqlite-v2/builder.js, verify.js).

const { FILTER_ROW_OPERATORS } = require('./meta');

const FILTER_OPS = new Set(FILTER_ROW_OPERATORS);
const SHAPES = new Set(['link', 'literal', 'both', 'identifier', 'record', 'union', 'item-use', 'mapping', 'reading']);
/** shapes without rows of their own (README.md "property"): rows a reading adds */
const READING_SHAPES = new Set(['item-use', 'mapping', 'reading']);
const ROLES = new Set(['language', 'status']);
const USE_ROLES = new Set(['fsn', 'synonym', 'display']);
const LOOKUP = new Set(['default', 'named', 'never']);
const EXPANSION = new Set(['asked', 'always', 'never']);
const READING_CODES = new Set(['inactive', 'deprecated', 'notSelectable']);
const LITERAL_TYPES = new Set(['code', 'Coding', 'string', 'integer', 'decimal', 'boolean', 'date', 'dateTime']);

/** catalog columns of earlier revisions: a file that has one is a writer's mistake */
const REMOVED_COLUMNS = Object.freeze([
  'filterable', 'filter_ops', 'report', 'reported_as', 'named_links', 'name_any_case', 'value_any_case',
  'default_value', 'match_display', 'selects_members', 'n_rows', 'target_kind',
]);

/** catalog columns required by the fhir-reading revision */
const REQUIRED_PROPERTY_COLUMNS = Object.freeze([
  'fhir_code', 'also_asked_as', 'lookup', 'expansion', 'lookup_rank', 'expansion_rank',
  'true_value', 'presentation', 'value_system', 'internal',
  'alias_parameter', 'alias_extension', 'alias_literals',
]);

/** what a filter row may read besides a property code (README.md "filter") */
const FILTER_READS = new Set(['concept', 'inactive', 'display', 'designations', 'grammar', '{1}']);

/**
 * The text of the first capturing group of a regular expression (JavaScript's group 1), or null.
 * A named group (`(?<name>...)`) captures and counts; other `(?` groups (`(?:`, `(?=`, `(?<=`...)
 * do not. Skips backslash escapes (`\(`) and character classes (`[(]`) so literal parens are never
 * misread as capture groups.
 */
function firstGroup(pattern) {
  if (typeof pattern !== 'string') return null;
  let inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\') { i++; continue; }
    if (ch === '[' && !inClass) { inClass = true; continue; }
    if (ch === ']' && inClass) { inClass = false; continue; }
    if (inClass) continue;
    const named = ch === '(' && pattern.startsWith('?<', i + 1) && pattern[i + 3] !== '=' && pattern[i + 3] !== '!';
    if (ch === '(' && (pattern[i + 1] !== '?' || named)) {
      // the group's text starts after a name
      const start = named ? pattern.indexOf('>', i) + 1 : i + 1;
      if (named && start === 0) return null;
      let depth = 0;
      let cls = false;
      for (let j = i; j < pattern.length; j++) {
        const c = pattern[j];
        if (c === '\\') { j++; continue; }
        if (c === '[' && !cls) { cls = true; continue; }
        if (c === ']' && cls) { cls = false; continue; }
        if (cls) continue;
        if (c === '(') depth++;
        else if (c === ')' && --depth === 0) return pattern.slice(start, j);
      }
      return null;
    }
  }
  return null;
}

/**
 * property.presentation: {value?: code|string|display|coding, parts?: [description|code-display|partCode|equivalence|version]};
 * equivalence and version only on a mapping row
 */
function isPresentation(v, shape) {
  const parts = ['description', 'code-display', 'partCode'].concat(shape === 'mapping' ? ['equivalence', 'version'] : []);
  return v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every((k) => k === 'value' || k === 'parts')
    && (v.value === undefined || ['code', 'string', 'display', 'coding'].includes(v.value))
    && (v.parts === undefined || (Array.isArray(v.parts) && v.parts.every((x) => parts.includes(x))));
}

/**
 * Validate the `property` table and `property_member` unions for a served code system.
 * Calls `fail(message)` (which must throw) on the first contract violation.
 * Returns raw rows + parsed helper maps so both Store and checkContracts avoid re-reading.
 */
function validateCatalogRows(db, csId, fail) {
  const cols = new Set(db.prepare('PRAGMA main.table_info(property)').all().map((c) => c.name));
  const old = REMOVED_COLUMNS.filter((c) => cols.has(c));
  if (old.length) fail(`property has the columns ${old.join(', ')} of an earlier revision`);
  const missing = REQUIRED_PROPERTY_COLUMNS.filter((c) => !cols.has(c));
  if (missing.length) fail(`property lacks the columns ${missing.join(', ')}`);

  const rows = db.prepare('SELECT * FROM main.property WHERE cs_id = ? ORDER BY id').all(csId);
  const byCode = new Map();
  const byId = new Map();
  const parsed = [];
  const aliasSchemes = [];

  for (const r of rows) {
    const pfail = (why) => fail(`property ${r.code}: ${why}`);
    if (!SHAPES.has(r.shape)) pfail(`shape ${r.shape}`);
    if (!LOOKUP.has(r.lookup)) pfail(`lookup ${r.lookup} (default, named or never)`);
    if (!EXPANSION.has(r.expansion)) pfail(`expansion ${r.expansion} (asked, always or never)`);
    for (const [col, label] of [['lookup_rank', 'lookupRank'], ['expansion_rank', 'expansionRank']]) {
      if (r[col] != null && !(Number.isSafeInteger(r[col]) && r[col] >= 0)) pfail(`${label} ${r[col]}`);
    }
    if (r.role != null && !ROLES.has(r.role)) pfail(`role ${r.role}`);
    if (r.internal && (r.lookup !== 'never' || r.expansion !== 'never' || r.uri != null)) {
      pfail('internal, and reported or with a uri');
    }
    const type = r.fhir_type || 'code';
    if (r.shape === 'reading' && !(READING_CODES.has(r.code) && type === 'boolean')) {
      pfail('a reading row is inactive, deprecated or notSelectable, of type boolean');
    }
    let alsoAskedAs = [];
    if (r.also_asked_as != null) {
      try { alsoAskedAs = JSON.parse(r.also_asked_as); } catch (e) { pfail(`also_asked_as ${r.also_asked_as}, not a list of names`); }
      if (!(Array.isArray(alsoAskedAs) && alsoAskedAs.every((x) => typeof x === 'string' && x))) {
        pfail(`also_asked_as ${r.also_asked_as}, not a list of names`);
      }
    }
    let presentation = null;
    if (r.presentation != null) {
      try { presentation = JSON.parse(r.presentation); } catch (e) { pfail(`presentation ${r.presentation}`); }
      if (!isPresentation(presentation, r.shape)) pfail(`presentation ${r.presentation}`);
    }
    let fields = null;
    if (r.fields != null) {
      try { fields = JSON.parse(r.fields); } catch (e) { pfail('fields is not JSON'); }
    }

    // alias columns: identifier rows only
    let aliasLiterals = null;
    let aliasParameter = null;
    let aliasExtension = null;
    const aliasCols = ['alias_parameter', 'alias_extension', 'alias_literals'].filter((c) => r[c] != null);
    if (aliasCols.length) {
      if (r.shape !== 'identifier') fail(`property ${r.code} has ${aliasCols.join(', ')}, which only an identifier row may have`);
      if (r.alias_literals != null) {
        let v;
        try { v = JSON.parse(r.alias_literals); } catch (e) { v = null; }
        if (!(v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((x) => typeof x === 'string'))) {
          pfail(`alias_literals ${r.alias_literals} is not {fhir code: template}`);
        }
        aliasLiterals = v;
      }
      if (r.alias_parameter != null) {
        if (typeof r.alias_parameter !== 'string' || r.alias_parameter === '') pfail(`alias_parameter ${r.alias_parameter} is not a name`);
        aliasParameter = r.alias_parameter;
      }
      if (r.alias_extension != null) {
        if (typeof r.alias_extension !== 'string' || r.alias_extension === '') pfail(`alias_extension ${r.alias_extension} is not a name`);
        aliasExtension = r.alias_extension;
      }
    }

    const entry = {
      raw: r,
      id: r.id,
      code: r.code,
      shape: r.shape,
      role: r.role,
      type,
      internal: !!r.internal,
      alsoAskedAs,
      presentation,
      fields,
      aliasLiterals,
      aliasParameter,
      aliasExtension,
    };
    if (aliasCols.length) aliasSchemes.push(entry);
    byCode.set(r.code, entry);
    byId.set(r.id, entry);
    parsed.push(entry);
  }

  // the rows the reader relies on being single: the hierarchy, the ordered link property
  if (rows.filter((r) => r.subsumption).length > 1) fail('more than one property with subsumption = 1');
  if (rows.filter((r) => r.ordered && r.shape === 'link').length > 1) fail('more than one ordered link property');
  // the name a row is reported under (fhir_code, else code) names one row; also_asked_as no other row's name
  const names = new Map();
  for (const r of rows) {
    if (r.internal || r.shape === 'record') continue;
    const name = r.fhir_code ?? r.code;
    if (names.has(name)) fail(`properties ${names.get(name)} and ${r.code} are both reported as ${name}`);
    names.set(name, r.code);
  }
  for (const e of parsed) {
    for (const x of e.alsoAskedAs) {
      if (names.has(x) && names.get(x) !== e.code) fail(`property ${e.code}: also asked as ${x}, the name of ${names.get(x)}`);
    }
  }
  // inverse_of names a row of the catalog
  for (const r of rows) if (r.inverse_of != null && !byId.has(r.inverse_of)) fail(`property ${r.code}: inverse_of ${r.inverse_of}, which is no property`);

  // union of identifier vs non-identifier rows
  const membersOf = new Map();
  for (const [a, c] of db.prepare('SELECT parent_id, child_id FROM main.property_member ORDER BY parent_id, child_id').raw().all()) {
    if (!byId.has(a) || !byId.has(c)) fail(`property_member (${a}, ${c}) names no property`);
    if (!membersOf.has(a)) membersOf.set(a, []);
    membersOf.get(a).push(c);
  }
  // a union may contain unions, but not itself
  const state = new Map();   // id -> 1 visiting, 2 done
  const visit = (id) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) fail(`property ${byId.get(id).code}: property_member rows make a cycle`);
    state.set(id, 1);
    for (const c of membersOf.get(id) || []) visit(c);
    state.set(id, 2);
  };
  for (const id of membersOf.keys()) visit(id);
  const storedOf = (id) => (membersOf.has(id) ? membersOf.get(id).flatMap(storedOf) : [id]);
  for (const entry of parsed) {
    if (entry.shape !== 'union' || !membersOf.has(entry.id)) continue;
    const all = storedOf(entry.id).map((id) => byId.get(id)).filter(Boolean);
    const hasIdent = all.some((m) => m.shape === 'identifier');
    const allIdent = all.length > 0 && all.every((m) => m.shape === 'identifier');
    if (hasIdent && !allIdent) fail(`property ${entry.code}: a union of identifier and other rows`);
  }

  if (aliasSchemes.filter((d) => d.aliasParameter != null).length > 1 || aliasSchemes.filter((d) => d.aliasExtension != null).length > 1) {
    fail('more than one property has alias_parameter or alias_extension');
  }

  const status = parsed.filter((d) => d.role === 'status');
  if (status.length > 1) fail('more than one property with role status');
  if (status.length && status[0].shape !== 'literal') fail(`the status property ${status[0].code} is not a literal`);

  return { parsed, byCode, byId, membersOf, aliasSchemes };
}

/**
 * Validate `item_use` table columns and rows against the catalog.
 */
function validateUsesTable(db, byCode, fail) {
  const cols = new Set(db.prepare('PRAGMA main.table_info(item_use)').all().map((c) => c.name));
  if (cols.has('reported_as')) fail('item_use has the column reported_as of an earlier revision');
  const missing = ['role', 'as_property', 'language_display_rank'].filter((c) => !cols.has(c));
  if (missing.length) fail(`item_use lacks the columns ${missing.join(', ')}`);

  const rows = db.prepare('SELECT use_id, system, code, display, role, as_property, language_display_rank FROM main.item_use').all();
  const asProperty = new Map();
  const uses = [];
  for (const u of rows) {
    if (u.role != null && !USE_ROLES.has(u.role)) fail(`item use ${u.code} has role ${u.role} (fsn, synonym, display or NULL)`);
    if (u.language_display_rank != null && !(Number.isSafeInteger(u.language_display_rank) && u.language_display_rank >= 0)) {
      fail(`item use ${u.code} has language_display_rank ${u.language_display_rank}`);
    }
    const use = {
      id: u.use_id,
      system: u.system,
      code: u.code,
      display: u.display,
      role: u.role ?? null,
      asProperty: u.as_property ?? null,
      languageDisplayRank: u.language_display_rank ?? null,
    };
    if (use.asProperty != null) {
      const d = byCode.get(use.asProperty);
      if (!d || d.shape !== 'item-use') fail(`item use ${u.code} names as_property ${use.asProperty}, which is no item-use property`);
      if (asProperty.has(use.asProperty)) fail(`two item uses name as_property ${use.asProperty}`);
      asProperty.set(use.asProperty, use);
    }
    uses.push(use);
  }
  for (const d of byCode.values()) {
    if (d.shape === 'item-use' && !asProperty.has(d.code)) {
      fail(`property ${d.code} has shape item-use, and no item use names it`);
    }
  }
  return { uses, asProperty };
}

/**
 * Validate `filter` table rows against the catalog and grammar.
 */
function validateFiltersTable(db, byCode, grammar, fail) {
  if (!db.prepare("SELECT 1 FROM main.sqlite_master WHERE type = 'table' AND name = 'filter'").get()) fail('no filter table');
  const filters = [];
  for (const r of db.prepare('SELECT * FROM main.filter ORDER BY id').all()) {
    const ffail = (why) => fail(`filter ${r.id} (${r.code ?? r.code_pattern}): ${why}`);
    const parse = (col) => { try { return JSON.parse(r[col]); } catch (e) { ffail(`${col} is not JSON`); } };

    if ((r.code == null) === (r.code_pattern == null)) ffail('exactly one of code and code_pattern must be set');
    let pattern = null;
    if (r.code_pattern != null) {
      try { pattern = new RegExp('^(?:' + r.code_pattern + ')$'); } catch (e) { ffail('code_pattern is not a regular expression'); }
    }
    const ops = parse('operators');
    if (!(Array.isArray(ops) && ops.length && new Set(ops).size === ops.length && ops.every((o) => FILTER_OPS.has(o)))) {
      ffail(`operators ${r.operators}`);
    }
    let reads = parse('reads');
    if (typeof reads === 'string') reads = [reads];
    if (!(Array.isArray(reads) && reads.length && reads.every((x) => typeof x === 'string' && x))) {
      ffail(`reads ${r.reads}`);
    }
    for (const x of reads) {
      if (FILTER_READS.has(x)) {
        if (x === 'grammar' && grammar == null) ffail('reads grammar, and the file has no grammar');
        if (x === '{1}' && !(r.code_pattern != null && firstGroup(r.code_pattern) != null)) ffail('reads {1} without a capture group');
        continue;
      }
      if (!byCode.get(x)) ffail(`reads ${x}, which is no property of the catalog`);
    }
    if (r.code != null && (byCode.get(r.code) || {}).internal) ffail(`named by the internal property ${r.code}`);
    const allowed = r.allowed_values == null ? null : parse('allowed_values');
    if (!(allowed === null || allowed === 'codes' || (Array.isArray(allowed) && allowed.every((x) => typeof x === 'string')))) {
      ffail(`allowed_values ${r.allowed_values}`);
    }
    if (!['any', 'exact'].includes(r.value_case)) ffail(`value_case ${r.value_case}`);
    const where = r.where_literal == null ? null : parse('where_literal');
    if (where !== null) {
      if (!(where && typeof where === 'object' && !Array.isArray(where))) ffail(`where_literal ${r.where_literal}`);
      for (const [k, v] of Object.entries(where)) {
        const d = byCode.get(k);
        if (!d || d.shape !== 'literal' || typeof v !== 'string') ffail(`where_literal names ${k}, which is no literal property`);
      }
    }
    let then = null;
    if (r.then_link != null) {
      then = byCode.get(r.then_link);
      if (!then || !['link', 'both', 'union'].includes(then.shape)) ffail(`then_link ${r.then_link} is no link property`);
    }
    filters.push({
      id: r.id, code: r.code, pattern, anyCase: !!r.code_any_case, description: r.description ?? null, operators: ops, reads,
      allowed, prefix: r.value_prefix ?? null, exactCase: r.value_case === 'exact', asDisplay: !!r.value_as_display, where, then,
    });
  }
  // two rows of one name have disjoint operators, or disjoint value prefixes (not exists)
  for (let i = 0; i < filters.length; i++) {
    for (let j = i + 1; j < filters.length; j++) {
      const a = filters[i], b = filters[j];
      if (a.code == null || a.code !== b.code) continue;
      const shared = a.operators.filter((o) => b.operators.includes(o));
      if (!shared.length) continue;
      const apart = a.prefix != null && b.prefix != null && !a.prefix.startsWith(b.prefix) && !b.prefix.startsWith(a.prefix) && !shared.includes('exists');
      if (!apart) fail(`filter ${b.id} (${b.code ?? b.code_pattern}): shares an operator with filter ${a.id} of the same code, and values could be read by both`);
    }
  }
  return filters;
}

/**
 * Validate conceptStatus and compatibility cross-references against the catalog.
 */
function validateStatusAndCompat(byCode, conceptStatus, compat, fail) {
  for (const e of conceptStatus || []) {
    const d = byCode.get(e.property);
    if (!d || d.shape !== 'literal') fail(`conceptStatus names ${e.property}, which is no literal property`);
  }
  for (const e of (compat && compat.statusReadingsIgnored) || []) {
    if (!(conceptStatus || []).some((x) => x.property === e.property)) {
      fail(`compatibility.statusReadingsIgnored names ${e.property}, which conceptStatus does not`);
    }
  }
  for (const e of (compat && compat.lookupRankWhenConceptHas) || []) {
    if (!byCode.get(e.property)) fail(`compatibility.lookupRankWhenConceptHas names ${e.property}, which is no property of the catalog`);
    const when = byCode.get(e.when);
    if (!when || when.shape !== 'literal') fail(`compatibility.lookupRankWhenConceptHas when ${e.when}, which is no literal property`);
  }
}

module.exports = {
  FILTER_OPS, SHAPES, READING_SHAPES, ROLES, USE_ROLES, LOOKUP, EXPANSION, READING_CODES, LITERAL_TYPES,
  REMOVED_COLUMNS, REQUIRED_PROPERTY_COLUMNS, FILTER_READS,
  firstGroup, isPresentation, validateCatalogRows, validateUsesTable, validateFiltersTable, validateStatusAndCompat,
};
