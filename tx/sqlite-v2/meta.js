'use strict';
// The meta table of a terminology file (tx-terminology/1): a closed list of keys. A reader knows
// every key below and refuses a file with any other key (the one open namespace is `provenance.`:
// informational, never read), and refuses a malformed value of a key it reads. The builder runs the
// same check on what it writes (tx/importers/sqlite-v2/builder.js).
//
// `requires` lists the features beyond the base format that the file's content uses; a feature this
// reader does not know refuses the file. A file without `requires` was written before it existed
// (a pre-requires file); readFileMeta is the one place that decides what that allows.

const FORMAT = 'tx-terminology/1';

/** the features a file may require, and what each means (README.md) */
const KNOWN_FEATURES = Object.freeze(['identifier-text']);

/** the features every file written from now on requires (the builder writes them) */
const WRITTEN_FEATURES = Object.freeze(['identifier-text']);

/** the word index scopes (which names the word index holds: tx/sqlite-v2/text-index.js) */
const WORD_SCOPES = Object.freeze(['snomed', 'loinc', 'rxnorm']);

/** the code grammars a file may state (behaviour.grammar) */
const GRAMMARS = Object.freeze([null, 'snomed', 'icd11', 'cpt']);

/** the FHIR filter operators (behaviour.filters) */
const FILTER_OPERATORS = Object.freeze(['=', 'is-a', 'descendent-of', 'is-not-a', 'regex', 'in', 'not-in', 'generalizes', 'child-of', 'descendent-leaf', 'exists']);

/** one entry of behaviour.filters: {code, operator: [FHIR filter operators, at least one], values?: [strings]} */
const isFilterSpec = (f) => isPlainObject(f) && onlyKeys(f, ['code', 'operator', 'values']) && isString(f.code)
  && isStrings(f.operator) && f.operator.length > 0 && f.operator.every((o) => FILTER_OPERATORS.includes(o))
  && (f.values === undefined || isStrings(f.values));

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isString = (v) => typeof v === 'string';
const isStrings = (a) => Array.isArray(a) && a.every(isString);
const isHex64 = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const isCount = (v) => Number.isSafeInteger(v) && v >= 0;
const onlyKeys = (o, keys) => Object.keys(o).every((k) => keys.includes(k));
const DECIMAL = /^(0|[1-9][0-9]*)$/;

/** a JSON value check: the text parses and the value passes */
const json = (check) => ({ json: true, check });
const text = (check) => ({ json: false, check });

/** key -> value check (the complete list; provenance.* aside) */
const KEYS = Object.freeze({
  format: text((v) => v === FORMAT),
  requires: json((v) => isStrings(v) && new Set(v).size === v.length),
  integrity: json((v) => isPlainObject(v) && onlyKeys(v, ['items', 'schema', 'catalog']) && isCount(v.items) && isHex64(v.schema) && isHex64(v.catalog)),
  languages: json(isStrings),
  displayContexts: json((v) => isPlainObject(v) && onlyKeys(v, ['relations', 'preferred', 'use']) && isStrings(v.relations)
    && isString(v.preferred) && (v.use == null || (isPlainObject(v.use) && onlyKeys(v.use, ['system', 'code']) && isString(v.use.code)
    && (v.use.system == null || isString(v.use.system))))),
  moduleDependencies: json((v) => Array.isArray(v) && v.every((r) => isStrings(r) && r.length === 4)),
  edition: text((v) => v !== ''),
  titles: json((v) => isPlainObject(v) && Object.values(v).every(isString)),
  'derived-by-importer': json((v) => Array.isArray(v) && v.every((d) => isPlainObject(d) && onlyKeys(d, ['table', 'name']) && isString(d.table) && isString(d.name))),
  'ix.ix_word.format': text((v) => v !== ''),
  'ix.ix_word.stemmers': json((v) => isPlainObject(v) && Object.values(v).every((s) => isString(s) && s !== '')),
  'ix.ix_word.scope': text((v) => WORD_SCOPES.includes(v)),
  'ix.ix_order.walk.reached': text((v) => DECIMAL.test(v) && Number.isSafeInteger(Number(v))),
  'behaviour.grammar': json((v) => GRAMMARS.includes(v)),
  'behaviour.filters': json((v) => v === null || (Array.isArray(v) && v.every(isFilterSpec))),
});

/**
 * Keys a pre-requires file may carry, accepted and ignored there (a file with `requires` that has
 * one is refused, as for any unknown key): every behaviour.* key but grammar and filters (they told a server how
 * to present the system; each server keeps those rules in code, tx/sqlite-v2/dialects.js),
 * linkOrder, searchTieBreak, and ix.ix_key.normalForm.stats (now provenance.normalFormStats).
 */
function isRetiredKey(key) {
  return (key.startsWith('behaviour.') && key !== 'behaviour.grammar' && key !== 'behaviour.filters')
    || key === 'linkOrder' || key === 'searchTieBreak' || key === 'ix.ix_key.normalForm.stats';
}

const isProvenance = (key) => key.startsWith('provenance.');

/**
 * Check a file's meta and return what the reader uses of it. Throws, naming the key, on an unknown
 * key, a malformed value, an unknown required feature, or (a finished file with `requires`) a missing
 * integrity, ix.ix_word.stemmers or ix.ix_word.scope.
 * @param {Map<string,string>|Iterable<[string,string]>} meta every row of the table (provenance.* is skipped)
 * @param {string} file the file's name, for messages
 * @param {object} [opts] { finished: false for a file still being built (the keys its last step
 *   writes may be missing) }
 * @returns {{preRequires: boolean, requires: string[]|null, integrity: object|null, grammar: string|null, filters: object[]|null,
 *   values: Map<string, *>}} values: the parsed value of every listed key present (retired keys left out)
 */
function readFileMeta(meta, file, opts = {}) {
  const name = typeof file === 'string' ? file : 'the file';
  const rows = new Map(meta);
  // the one place that decides what a file written before `requires` existed is allowed
  const preRequires = !rows.has('requires');
  const values = new Map();
  for (const [key, raw] of rows) {
    if (isProvenance(key)) continue;
    const spec = KEYS[key];
    if (!spec) {
      if (preRequires && isRetiredKey(key)) continue;
      throw new Error(`${name}: unknown meta key ${key}${isRetiredKey(key) ? ' (a retired key, refused in a file with requires)' : ''}`);
    }
    if (typeof raw !== 'string') throw new Error(`${name}: meta ${key} is not text`);
    let v = raw;
    if (spec.json) {
      try { v = JSON.parse(raw); } catch (e) { throw new Error(`${name}: meta ${key} is not JSON: ${raw.slice(0, 200)}`); }
    }
    if (!spec.check(v)) throw new Error(`${name}: meta ${key} has a malformed value: ${raw.slice(0, 200)}`);
    values.set(key, v);
  }
  if (!values.has('format')) throw new Error(`${name}: no meta format`);
  const requires = preRequires ? null : values.get('requires');
  if (requires) {
    for (const f of requires) {
      if (!KNOWN_FEATURES.includes(f)) throw new Error(`${name} requires the feature ${f}, which this server does not know (it knows ${KNOWN_FEATURES.join(', ')})`);
    }
    if (opts.finished !== false) {
      if (!values.has('integrity')) throw new Error(`${name}: a file with requires carries meta integrity; it has none`);
      if (values.has('ix.ix_word.format')) {
        for (const k of ['ix.ix_word.stemmers', 'ix.ix_word.scope']) {
          if (!values.has(k)) throw new Error(`${name}: a file with requires and ix.ix_word.format carries meta ${k}; it has none`);
        }
      }
    }
  }
  return {
    preRequires,
    requires,
    integrity: preRequires ? null : (values.get('integrity') || null),
    grammar: values.has('behaviour.grammar') ? values.get('behaviour.grammar') : null,
    filters: values.has('behaviour.filters') ? values.get('behaviour.filters') : null,
    values,
  };
}

module.exports = { readFileMeta, isRetiredKey, KEYS, KNOWN_FEATURES, WRITTEN_FEATURES, WORD_SCOPES, GRAMMARS, FILTER_OPERATORS, FORMAT };
