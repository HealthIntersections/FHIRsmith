'use strict';
// The meta table of a terminology file (tx-terminology/1; tx/sqlite-v2/README.md "Meta"):
//
//   - `requires` lists the features the file's content uses that a reader must understand; a
//     reader refuses a file that requires a feature it does not know.
//   - A reader ignores a key it does not know (a writer that adds something every reader must
//     understand names a feature in `requires`). A known key with a malformed value is refused.
//   - A builder checks every key it writes against its own list (KEYS here, plus WRITER_KEYS) and
//     refuses to finish a file with a key it does not know, so a typo is caught when it is made.
//     `provenance.*` is free-form.
//
// readMeta is the one check; the reader (store.js) and the builder (tx/importers/sqlite-v2/builder.js)
// both run it.

const FORMAT = 'tx-terminology/1';

/** the features a file may require (README.md "requires") */
const KNOWN_FEATURES = Object.freeze(['identifier-text']);

/** the features every file this builder writes requires */
const WRITTEN_FEATURES = Object.freeze(['identifier-text']);

/** the FHIR filter operators (behaviour.filters, property.filter_ops) */
const FILTER_OPERATORS = Object.freeze(['=', 'is-a', 'descendent-of', 'is-not-a', 'regex', 'in', 'not-in', 'generalizes', 'child-of', 'descendent-leaf', 'exists']);

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isString = (v) => typeof v === 'string';
const isStrings = (a) => Array.isArray(a) && a.every(isString);
const onlyKeys = (o, keys) => Object.keys(o).every((k) => keys.includes(k));
const isBool = (v) => v === true || v === false;
const isHex64 = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const isCount = (v) => Number.isSafeInteger(v) && v >= 0;
const DECIMAL = /^(0|[1-9][0-9]*)$/;

/** one entry of behaviour.filters: {code, operator: [FHIR filter operators, at least one], values?: [strings]} */
const isFilterSpec = (f) => isPlainObject(f) && onlyKeys(f, ['code', 'operator', 'values', 'property', 'where']) && isString(f.code)
  && isStrings(f.operator) && f.operator.length > 0 && f.operator.every((o) => FILTER_OPERATORS.includes(o))
  && (f.values === undefined || isStrings(f.values))
  && (f.property === undefined || (isString(f.property) && f.property !== ''))
  && (f.where === undefined || (isPlainObject(f.where) && Object.values(f.where).every(isString)));

/**
 * ix.ix_word.names: which names the word index holds, and so which names text search reads
 * (README.md "Word index"): {display?: tag, items?: {active?, designations?, excludeUses?,
 * conceptsWith?, language?}, counts?}
 */
const isNames = (v) => isPlainObject(v) && onlyKeys(v, ['display', 'items', 'counts'])
  && (v.display === undefined || (isString(v.display) && v.display !== ''))
  && (v.counts === undefined || isBool(v.counts))
  && (v.items === undefined || (isPlainObject(v.items) && onlyKeys(v.items, ['active', 'designations', 'excludeUses', 'includeUses', 'conceptsWith', 'language'])
    && (v.items.active === undefined || isBool(v.items.active))
    && (v.items.designations === undefined || isBool(v.items.designations))
    && (v.items.excludeUses === undefined || isStrings(v.items.excludeUses))
    && (v.items.includeUses === undefined || (Array.isArray(v.items.includeUses) && v.items.includeUses.every((u) => u === null || (isString(u) && u !== ''))))
    && (v.items.conceptsWith === undefined || (isString(v.items.conceptsWith) && v.items.conceptsWith !== ''))
    && (v.items.language === undefined || (isString(v.items.language) && v.items.language !== ''))));

/** a JSON value: the text parses and the value passes; text: the text itself passes */
const json = (check, dflt) => ({ json: true, check, default: dflt });
const text = (check, dflt) => ({ json: false, check, default: dflt });

/**
 * The keys this reader knows: key -> {json, check, default}. A key that is absent has its default.
 * The behaviour.* keys are README.md "Behaviour settings".
 */
const KEYS = Object.freeze({
  format: text((v) => v === FORMAT),
  requires: json((v) => isStrings(v) && new Set(v).size === v.length, []),
  // optional facts a tool checks on request (integrity.js, verify.js); readers do not
  integrity: json((v) => isPlainObject(v) && onlyKeys(v, ['items', 'schema', 'catalog']) && isCount(v.items) && isHex64(v.schema) && isHex64(v.catalog), null),
  // release facts with no column
  languages: json(isStrings, []),
  displayContexts: json((v) => isPlainObject(v) && isStrings(v.relations) && isString(v.preferred)
    && (v.use == null || (isPlainObject(v.use) && isString(v.use.code))), null),
  moduleDependencies: json((v) => Array.isArray(v) && v.every((r) => Array.isArray(r) && r.length === 4), []),
  edition: text((v) => v !== '', null),
  titles: json((v) => isPlainObject(v) && Object.values(v).every(isString), {}),
  // the only properties an expansion of all properties lists, in order, with their URIs (ICD-11 files)
  propertyUris: json((v) => Array.isArray(v) && v.every((x) => Array.isArray(x) && x.length === 2 && isString(x[0]) && x[0] !== '' && isString(x[1]) && x[1] !== ''), null),
  'derived-by-importer': json((v) => Array.isArray(v) && v.every((d) => isPlainObject(d) && isString(d.table) && isString(d.name)), []),
  // facts about indexes
  'ix.ix_word.format': text((v) => v !== '', null),
  'ix.ix_word.stemmers': json((v) => isPlainObject(v) && Object.values(v).every((x) => isString(x) && x !== ''), null),
  'ix.ix_word.names': json(isNames, null),
  // order (README.md "Order"): plain text values
  linkOrder: text((v) => ['property', 'seq', 'property-seq', 'target-int'].includes(v), 'property'),
  searchTieBreak: text((v) => ['rank', 'display', 'code', 'code-length'].includes(v), null),
  // behaviour settings
  // an open string: a reader refuses a grammar it does not implement (index.js)
  'behaviour.grammar': json((v) => v === null || (isString(v) && v !== ''), null),
  'behaviour.filters': json((v) => v === null || (Array.isArray(v) && v.every(isFilterSpec)), null),
  'behaviour.expansionOrder': json((v) => ['ids', 'stored', 'stored-self-first'].includes(v), 'ids'),
  'behaviour.lookupName': json((v) => v === 'name' || v === 'title', 'name'),
  'behaviour.versionAlgorithm': json((v) => v === null || isString(v), null),
  'behaviour.designationUses': json((v) => v === 'keep' || v === 'drop', 'keep'),
  'behaviour.distinctDesignationTexts': json(isBool, false),
  'behaviour.preferredForLanguage': json(isBool, false),
  // identifier-aliased codes: {parameter?, extension?, literals?} (README.md "Behaviour settings")
  'behaviour.aliases': json((v) => v === null || (isPlainObject(v) && onlyKeys(v, ['parameter', 'extension', 'literals'])
    && (v.parameter === undefined || (isString(v.parameter) && v.parameter !== ''))
    && (v.extension === undefined || (isString(v.extension) && v.extension !== ''))
    && (v.literals === undefined || (isPlainObject(v.literals) && Object.values(v.literals).every(isString)))), null),
  // the property whose rows mark the concepts answers select (others are in the file, never selected)
  'behaviour.domain': json((v) => v === null || (isString(v) && v !== ''), null),
  // the order of $lookup's properties: {ranks: {name: int}, concept?: int, other: int, byCode?: bool}
  'behaviour.lookupOrder': json((v) => v === null || (isPlainObject(v) && onlyKeys(v, ['ranks', 'concept', 'other', 'byCode'])
    && isPlainObject(v.ranks) && Object.values(v.ranks).every(Number.isSafeInteger) && Number.isSafeInteger(v.other)
    && (v.concept === undefined || Number.isSafeInteger(v.concept)) && (v.byCode === undefined || isBool(v.byCode))), null),
  // implicit ConceptMaps over mapping rows: {base, maps: [[target system, key]], used?}
  'behaviour.implicitMaps': json((v) => v === null || (isPlainObject(v) && onlyKeys(v, ['base', 'maps', 'used']) && isString(v.base) && v.base !== ''
    && Array.isArray(v.maps) && v.maps.every((m) => Array.isArray(m) && m.length === 2 && isString(m[0]) && isString(m[1]) && m[1] !== '')
    && (v.used === undefined || (isString(v.used) && v.used !== ''))), null),
  // plain answer facts (README.md "Behaviour settings")
  'behaviour.displayRegex': json((v) => v === 'display' || v === 'designations', 'display'),
  'behaviour.generalizesExcludesSelf': json(isBool, false),
  'behaviour.wholeActiveOnly': json(isBool, false),
  'behaviour.lookupDefinition': json(isBool, true),
  'behaviour.keepDuplicateDesignations': json(isBool, false),
  'behaviour.plainDesignationIsDisplay': json(isBool, false),
  'behaviour.wholeSystem': json((v) => ['list', 'empty', 'refuse'].includes(v), 'list'),
  'behaviour.locateMessage': json((v) => v === null || (isString(v) && v.includes('{code}')), null),
  'behaviour.filterLocateMessage': json((v) => v === null || (isString(v) && v.includes('{code}')), null),
  'behaviour.filterCheckMessage': json((v) => v === null || (isString(v) && v.includes('{code}')), null),
  'behaviour.versionFormat': json((v) => v === null || v === 'MMDDYYYY', null),
  'behaviour.inactiveDesignations': json((v) => ['omit', 'status', 'plain'].includes(v), 'omit'),
  'behaviour.displayDesignation': json((v) => ['none', 'first', 'distinct'].includes(v), 'first'),
  'behaviour.deprecatedStatus': json(isStrings, []),
  'behaviour.declaresProperties': json(isBool, true),
  'behaviour.implicitValueSets': json((v) => v === null || (isString(v) && v !== ''), null),
  'behaviour.displayLanguage': json((v) => v === null || (isString(v) && v !== ''), null),
  'behaviour.expansionLimit': json(isCount, 0),
  // the text search algorithm (text-index.js TEXT_SEARCHES); an open name, null: the generic one
  'behaviour.textSearch': json((v) => v === null || (isString(v) && v !== ''), null),
  'behaviour.lookupCopyright': json(isBool, false),
  'behaviour.lookupDesignationCode': json((v) => v === null || (isString(v) && v !== ''), null),
});

/** key patterns this reader knows (one entry per family): [test, spec] */
const KEY_PATTERNS = Object.freeze([
  // the number of concepts a stored walk reaches (orders.js)
  [(k) => /^ix\.ix_order\.[^.]+\.reached$/.test(k), text((v) => DECIMAL.test(v) && Number.isSafeInteger(Number(v)), null)],
]);

/** keys a builder of this repository writes that no reader reads (informational) */
const WRITER_KEYS = Object.freeze({});
/** key patterns of the same kind: statistics of an ix_key index an importer writes (SNOMED CT normal forms) */
const WRITER_PATTERNS = Object.freeze([[(k) => /^ix\.ix_key\.[^.]+\.stats$/.test(k), json(isPlainObject, null)]]);

const isProvenance = (key) => key.startsWith('provenance.');

function specOf(key) {
  if (Object.prototype.hasOwnProperty.call(KEYS, key)) return KEYS[key];
  for (const [test, spec] of KEY_PATTERNS) if (test(key)) return spec;
  return null;
}

/**
 * Check a file's meta and return the values of the keys this reader knows (defaults filled in for
 * the behaviour and requires keys). Throws, naming key and value, on a malformed value of a
 * known key, and on a required feature this reader does not know.
 * @param {Map<string,string>|Iterable<[string,string]>} meta the rows of the table
 * @param {string} file the file's name, for messages
 * @param {object} [opts] { writer: true: the builder's check (a key it does not know is an error) }
 * @returns {{values: Map<string, *>, requires: string[], behaviour: object, linkOrder: string,
 *   searchTieBreak: string|null, ignored: string[]}}
 */
function readMeta(meta, file, opts = {}) {
  const name = typeof file === 'string' ? file : 'the file';
  const values = new Map();
  const ignored = [];
  for (const [key, raw] of meta) {
    if (isProvenance(key)) continue;
    const spec = specOf(key) || (opts.writer ? (WRITER_KEYS[key] || (WRITER_PATTERNS.find(([t]) => t(key)) || [])[1]) : null);
    if (!spec) {
      if (opts.writer) throw new Error(`${name}: meta ${key} is not a key this builder knows (a typo?)`);
      ignored.push(key);
      continue;
    }
    if (typeof raw !== 'string') throw new Error(`${name}: meta ${key} is not text`);
    let v = raw;
    if (spec.json) {
      try { v = JSON.parse(raw); } catch (e) { throw new Error(`${name}: meta ${key} = ${raw.slice(0, 200)} is not JSON`); }
    }
    if (!spec.check(v)) throw new Error(`${name}: meta ${key} = ${raw.slice(0, 200)} is not a value this server knows`);
    values.set(key, v);
  }
  const requires = values.get('requires') || [];
  for (const f of requires) {
    if (!KNOWN_FEATURES.includes(f)) throw new Error(`${name} requires the feature ${f}, which this server does not know (it knows ${KNOWN_FEATURES.join(', ')})`);
  }
  const get = (key) => (values.has(key) ? values.get(key) : KEYS[key].default);
  const behaviour = {};
  for (const key of Object.keys(KEYS)) if (key.startsWith('behaviour.')) behaviour[key.substring('behaviour.'.length)] = get(key);
  return {
    values, requires, ignored,
    behaviour: Object.freeze(behaviour),
    linkOrder: get('linkOrder'),
    searchTieBreak: get('searchTieBreak'),
  };
}

module.exports = { readMeta, KEYS, WRITER_KEYS, KNOWN_FEATURES, WRITTEN_FEATURES, FILTER_OPERATORS, FORMAT };
