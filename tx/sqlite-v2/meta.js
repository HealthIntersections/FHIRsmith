'use strict';
// The meta table of a terminology file (tx-terminology/1, revision fhir-reading; tx/sqlite-v2/README.md "Meta"):
//
//   - `requires` lists the features the file's content uses that a reader must understand; a
//     reader refuses a file that requires a feature it does not know. Every file of this revision
//     requires `identifier-text` and `fhir-reading`; a file without `fhir-reading` was written
//     before it and is refused (there is no reading of the earlier keys).
//   - A reader ignores a key it does not know (a writer that adds something every reader must
//     understand names a feature in `requires`). A known key with a malformed value is refused,
//     and so is a key of the earlier revisions (behaviour.*, linkOrder, searchTieBreak,
//     propertyUris, ix.ix_word.names): in a file that says fhir-reading it is a writer's mistake.
//   - A builder checks every key it writes against KEYS / KEY_PATTERNS and refuses to finish a
//     file with a key it does not know, so a typo is caught when it is made.
//     `provenance.*` is free-form.
//   - The messages a file gives (compatibility *MessageId) are named by message id, translated by the
//     server (translations/Messages.properties); a message id the server does not have is refused,
//     and so are the members of earlier files that carried a message's text.
//
// readMeta is the one check; the reader (store.js) and the builder (tx/importers/sqlite-v2/builder.js)
// both run it.

const { englishMessage } = require('../../library/i18n/i18nsupport');

const FORMAT = 'tx-terminology/1';

/** the features a file may require (README.md "Identification") */
const KNOWN_FEATURES = Object.freeze(['identifier-text', 'fhir-reading']);

/** the features every file this builder writes requires */
const WRITTEN_FEATURES = Object.freeze(['identifier-text', 'fhir-reading']);

/** the marker of this revision */
const REVISION = 'fhir-reading';

/** the FHIR filter operators (a filter row's operators; an implicit value set template's op) */
const FILTER_OPERATORS = Object.freeze(['=', 'is-a', 'descendent-of', 'is-not-a', 'regex', 'in', 'not-in', 'generalizes', 'child-of', 'descendent-leaf', 'exists']);

/**
 * the words of filter.operators: the FHIR filter operators and `of`, which is no filter operator: it
 * offers VCL `of` and set-valued `in` on the row (README.md "filter")
 */
const FILTER_ROW_OPERATORS = Object.freeze([...FILTER_OPERATORS, 'of']);

/** the meanings conceptStatus may give a value (README.md "conceptStatus") */
const STATUS_MEANINGS = Object.freeze(['inactive', 'deprecated', 'notSelectable', 'unlisted']);

/** the words of each order member, and the member's default (README.md "order") */
const ORDER_WORDS = Object.freeze({
  expansion: { words: ['id', 'stored', 'code'], default: ['id'] },
  searchTies: { words: ['id', 'stored', 'code', 'code-number', 'display'], default: ['id'] },
  links: { words: ['property-id', 'property', 'group', 'stored', 'code', 'code-number'], default: ['property-id', 'group', 'code'] },
  literals: { words: ['property-id', 'property', 'group', 'stored', 'value'], default: ['property-id', 'group', 'value'] },
});

/** meta keys of the earlier revisions: a file of this revision that has one is refused */
const REMOVED_KEYS = Object.freeze(['linkOrder', 'searchTieBreak', 'propertyUris', 'ix.ix_word.names']);

/**
 * compatibility members of earlier files, which carried a message's text rather than its id: a
 * file that has one is refused as written before this revision (re-import it)
 */
const REMOVED_COMPATIBILITY = Object.freeze(['unknownCodeMessage', 'filterUnknownCodeMessage', 'filterRejectMessage', 'wholeSystemRefusalMessage']);

/** the values a message reference's params may name (README.md "Compatibility") */
const MESSAGE_PARAMS = Object.freeze(['code', 'system', 'version']);

/**
 * compatibility members that asked for a classic provider's answer where it differed (LOINC, SNOMED
 * CT, RxNorm and OMOP files written before those were dropped): a file that has one would answer
 * differently now, so it is refused as one to re-import, not as a file with an unknown member
 */
const RETIRED_COMPATIBILITY = Object.freeze(['isAListsFocusFirst', 'displayDesignation', 'expansionNeverNests', 'missingValueFiltersAs']);

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isString = (v) => typeof v === 'string';
const isText = (v) => typeof v === 'string' && v !== '';
const isStrings = (a) => Array.isArray(a) && a.every(isString);
const isTexts = (a) => Array.isArray(a) && a.every(isText);
const isDistinct = (a) => new Set(a).size === a.length;
const onlyKeys = (o, keys) => Object.keys(o).every((k) => keys.includes(k));
const isBool = (v) => v === true || v === false;
const isHex64 = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const isCount = (v) => Number.isSafeInteger(v) && v >= 0;
const isPositive = (v) => Number.isSafeInteger(v) && v >= 1;
const opt = (v, check) => v === undefined || check(v);
const DECIMAL = /^(0|[1-9][0-9]*)$/;

/**
 * a message reference: {id, params?}: id a message id of the server's translations
 * (translations/Messages.properties), params what fills its {0}, {1}, ... in order (MESSAGE_PARAMS)
 */
const isMessageRef = (v) => isPlainObject(v) && onlyKeys(v, ['id', 'params']) && typeof v.id === 'string' && /^[A-Za-z][A-Za-z0-9_.]*$/.test(v.id)
  && opt(v.params, (p) => Array.isArray(p) && p.every((x) => MESSAGE_PARAMS.includes(x)));

/** conceptStatus (and compatibility.statusReadingsIgnored): [{property, values: {value: [meaning, ...]}}], one entry per property */
const isStatusReadings = (v) => Array.isArray(v) && isDistinct(v.map((e) => e && e.property))
  && v.every((e) => isPlainObject(e) && onlyKeys(e, ['property', 'values']) && isText(e.property) && isPlainObject(e.values)
    && Object.values(e.values).every((m) => Array.isArray(m) && m.length > 0 && isDistinct(m) && m.every((x) => STATUS_MEANINGS.includes(x))));

/** expansionLimits: {maxCodes?, wholeSystem?} */
const isExpansionLimits = (v) => isPlainObject(v) && onlyKeys(v, ['maxCodes', 'wholeSystem'])
  && opt(v.maxCodes, isPositive) && opt(v.wholeSystem, (x) => x === 'list' || x === 'refuse');

/** order: each member a list of its words */
const isOrder = (v) => isPlainObject(v) && onlyKeys(v, Object.keys(ORDER_WORDS))
  && Object.entries(v).every(([k, l]) => Array.isArray(l) && l.length > 0 && isDistinct(l) && l.every((w) => ORDER_WORDS[k].words.includes(w)));

/** search: {names?, candidates?, codeMatch?, codeHits?, nameScore?, shortlist?, supplementsChooseLanguage?} */
const isSearchNames = (v) => isPlainObject(v) && onlyKeys(v, ['display', 'items']) && opt(v.display, isText)
  && opt(v.items, (it) => isPlainObject(it) && onlyKeys(it, ['active', 'designations', 'includeUses', 'excludeUses', 'language'])
    && opt(it.active, isBool) && opt(it.designations, isBool) && opt(it.excludeUses, isTexts) && opt(it.language, isText)
    && opt(it.includeUses, (u) => Array.isArray(u) && u.every((x) => x === null || isText(x))));
const isSearch = (v) => isPlainObject(v)
  && onlyKeys(v, ['names', 'candidates', 'codeMatch', 'codeHits', 'nameScore', 'shortlist', 'supplementsChooseLanguage'])
  && opt(v.names, isSearchNames)
  && opt(v.candidates, (c) => isPlainObject(c) && onlyKeys(c, ['active', 'hasLiteral']) && opt(c.active, isBool)
    && opt(c.hasLiteral, (h) => isPlainObject(h) && onlyKeys(h, ['property', 'except']) && isText(h.property) && opt(h.except, isStrings)))
  && opt(v.codeMatch, (x) => x === 'text-prefix' || x === 'number-prefix')
  && opt(v.codeHits, (x) => x === 'merged' || x === 'first')
  && opt(v.nameScore, (x) => x === 'distinct-words' || x === 'as-written')
  && opt(v.shortlist, isPositive) && opt(v.supplementsChooseLanguage, isBool);

/** version: {match?, partial?, describe?} */
const isVersion = (v) => isPlainObject(v) && onlyKeys(v, ['match', 'partial', 'describe'])
  && opt(v.match, (x) => x === 'exact' || x === 'prefix') && opt(v.partial, isText) && opt(v.describe, (x) => x === 'release-date');

/** implicitValueSets: a list of templates, each {url, v?, mustBeCode?, include | enumerate, name?, title?, description?} or {grammar} */
const isFilterSpec = (f) => isPlainObject(f) && onlyKeys(f, ['property', 'op', 'value']) && isText(f.property) && FILTER_OPERATORS.includes(f.op) && isString(f.value);
const isValidRegex = (s) => { try { new RegExp(s); return true; } catch (e) { return false; } };
/** a template text: a string whose placeholders are {v}, {v_}, {display}, {version} only */
const isTemplateText = (s) => isString(s) && (s.match(/\{[^}]*\}/g) || []).every((x) => ['{v}', '{v_}', '{display}', '{version}'].includes(x));
const isTemplate = (t) => isPlainObject(t) && (Object.keys(t).length === 1 && isText(t.grammar)
  || (onlyKeys(t, ['url', 'v', 'mustBeCode', 'include', 'enumerate', 'name', 'title', 'description']) && isText(t.url)
    && opt(t.v, (x) => isString(x) && isValidRegex(x)) && opt(t.mustBeCode, isBool)
    && ((t.include !== undefined) !== (t.enumerate !== undefined))
    && opt(t.include, isPlainObject) && opt(t.enumerate, isFilterSpec)
    && opt(t.name, isTemplateText) && opt(t.title, isTemplateText) && opt(t.description, isTemplateText)));
const isImplicitValueSets = (v) => Array.isArray(v) && v.every(isTemplate);

/** implicitMaps: {base?, maps?, used?, forwardOnly?, associations?, within?, through?} */
const isImplicitMaps = (v) => isPlainObject(v) && onlyKeys(v, ['base', 'maps', 'used', 'forwardOnly', 'associations', 'within', 'through'])
  && ((v.base === undefined) === (v.maps === undefined))
  // within: maps from this system to itself over the mapping rows of a property; through: maps
  // between two systems of maps, through this system's concepts and the rows of a property
  && opt(v.within, (w) => v.base !== undefined && Array.isArray(w) && w.every((x) => isPlainObject(x) && onlyKeys(x, ['key', 'property'])
    && isText(x.key) && isText(x.property)))
  && opt(v.through, (t) => v.base !== undefined && isPlainObject(t) && onlyKeys(t, ['key', 'property']) && isText(t.key) && isText(t.property))
  && opt(v.base, isText)
  && opt(v.maps, (m) => Array.isArray(m) && m.every((x) => Array.isArray(x) && x.length === 2 && isText(x[0]) && isText(x[1])))
  && opt(v.used, isText) && opt(v.forwardOnly, isBool)
  && opt(v.associations, (a) => Array.isArray(a) && a.every((x) => isPlainObject(x) && onlyKeys(x, ['relation', 'equivalence', 'relationship'])
    && isText(x.relation) && isText(x.equivalence) && isText(x.relationship)));

/** compatibility: each member and its check (README.md "compatibility"); an unknown member is refused */
const COMPATIBILITY = Object.freeze({
  statusReadingsIgnored: isStatusReadings,
  generalizesLeavesOutFocus: isBool,
  wholeSystemIncludeActiveOnly: isBool,
  wholeSystemIncludeEmpty: isBool,
  lookupOmitsTextDefinitions: isBool,
  designationUse: (x) => x === 'source' || x === 'none',
  typedDesignationsInLookup: isBool,
  lookupListsCopyright: isBool,
  lookupNameIsTitle: isBool,
  expansionDeclaresProperties: isBool,
  expansionKeepsRepeatedDesignations: isBool,
  unknownCodeMessageId: isMessageRef,
  filterUnknownCodeMessageId: isMessageRef,
  filterRejectMessageId: isMessageRef,
  translationDisplayIsSourceDisplay: isBool,
  lookupRankWhenConceptHas: (x) => Array.isArray(x) && x.every((e) => isPlainObject(e) && onlyKeys(e, ['property', 'rank', 'when'])
    && isText(e.property) && isCount(e.rank) && isText(e.when)),
});
const COMPATIBILITY_DEFAULTS = Object.freeze({
  statusReadingsIgnored: [], generalizesLeavesOutFocus: false, wholeSystemIncludeActiveOnly: false,
  wholeSystemIncludeEmpty: false, lookupOmitsTextDefinitions: false,
  designationUse: 'source', typedDesignationsInLookup: false, lookupListsCopyright: false, lookupNameIsTitle: false,
  expansionDeclaresProperties: true, expansionKeepsRepeatedDesignations: false, unknownCodeMessageId: null,
  filterUnknownCodeMessageId: null, filterRejectMessageId: null, translationDisplayIsSourceDisplay: false,
  lookupRankWhenConceptHas: [],
});
/** the compatibility members that name a message (their ids are checked against the translations) */
const MESSAGE_REFS = Object.freeze(['unknownCodeMessageId', 'filterUnknownCodeMessageId', 'filterRejectMessageId']);
const isCompatibility = (v) => isPlainObject(v) && Object.entries(v).every(([k, x]) => Object.prototype.hasOwnProperty.call(COMPATIBILITY, k) && COMPATIBILITY[k](x));

/** a JSON value: the text parses and the value passes; text: the text itself passes */
const json = (check, dflt) => ({ json: true, check, default: dflt });
const text = (check, dflt) => ({ json: false, check, default: dflt });

/** The keys this reader knows: key -> {json, check, default}. A key that is absent has its default. */
const KEYS = Object.freeze({
  format: text((v) => v === FORMAT),
  requires: json((v) => isStrings(v) && isDistinct(v), []),
  // the last write of the step that finishes a file (builder.js finishFile): a file without it is
  // refused (store.js checkFormat: an import that stopped part way)
  complete: text((v) => v === 'true', null),
  // optional facts a tool checks on request (integrity.js, verify.js); readers do not
  integrity: json((v) => isPlainObject(v) && onlyKeys(v, ['items', 'schema', 'catalog']) && isCount(v.items) && isHex64(v.schema) && isHex64(v.catalog), null),
  // release facts with no column
  languages: json(isStrings, []),
  displayContexts: json((v) => isPlainObject(v) && isStrings(v.relations) && isString(v.preferred)
    && (v.use == null || (isPlainObject(v.use) && isString(v.use.code))), null),
  moduleDependencies: json((v) => Array.isArray(v) && v.every((r) => Array.isArray(r) && r.length === 4), []),
  edition: text((v) => v !== '', null),
  titles: json((v) => isPlainObject(v) && Object.values(v).every(isString), {}),
  'derived-by-importer': json((v) => Array.isArray(v) && v.every((d) => isPlainObject(d) && isString(d.table) && isString(d.name)), []),
  // the FHIR reading (README.md "Meta keys")
  conceptStatus: json(isStatusReadings, []),
  expansionLimits: json(isExpansionLimits, {}),
  order: json(isOrder, {}),
  search: json(isSearch, null),
  version: json(isVersion, { match: 'exact' }),
  implicitValueSets: json(isImplicitValueSets, []),
  implicitMaps: json(isImplicitMaps, {}),
  // an open name: a reader refuses a grammar it does not implement (index.js)
  grammar: json(isText, null),
  compatibility: json(isCompatibility, {}),
  // the link a page gives a code: a URL with {code}, the code URI-encoded (README.md "Code links")
  codeLink: json((v) => isString(v) && v.includes('{code}'), null),
  // facts about indexes
  // the rules the word index was made by: only those this server implements (text-index.js FORMAT);
  // an index made by other rules would give other answers
  'ix.ix_word.format': text((v) => v === require('./text-index').FORMAT, null),
  'ix.ix_word.stemmers': json((v) => isPlainObject(v) && Object.values(v).every((x) => isString(x) && x !== ''), null),
  // no concept has more than one active hierarchy link (indexes.js); exactly where the file has a hierarchy
  'ix.ix_set.hierarchyIsTree': text((v) => v === 'true' || v === 'false', null),
});

/** key patterns this reader knows (one entry per family): [test, spec] */
const KEY_PATTERNS = Object.freeze([
  // the number of concepts a stored walk reaches (orders.js)
  [(k) => /^ix\.ix_order\.[^.]+\.reached$/.test(k), text((v) => DECIMAL.test(v) && Number.isSafeInteger(Number(v)), null)],
  // statistics of an ix_key index an importer writes (SNOMED CT normal forms; informational)
  [(k) => /^ix\.ix_key\.[^.]+\.stats$/.test(k), json(isPlainObject, null)],
]);

const isProvenance = (key) => key.startsWith('provenance.');

function specOf(key) {
  if (Object.prototype.hasOwnProperty.call(KEYS, key)) return KEYS[key];
  for (const [test, spec] of KEY_PATTERNS) if (test(key)) return spec;
  return null;
}

/**
 * The FHIRsmith release whose importers wrote a file (meta provenance.fhirsmith, which the builder
 * writes; files written before 1.2.0 have none): for the messages that refuse a file, and nothing
 * else - what a reader can read is decided by the format and requires. Only a value that looks
 * like a version is quoted: it is read from a file, into a message.
 * @param {object} db an open better-sqlite3 handle on the file
 * @returns {string|null}
 */
function writtenBy(db) {
  let v = null;
  try {
    v = db.prepare("SELECT value FROM main.meta WHERE key = 'provenance.fhirsmith'").pluck().get();
  } catch (e) {
    return null;
  }
  return typeof v === 'string' && /^[0-9A-Za-z][0-9A-Za-z.+-]{0,39}$/.test(v) ? v : null;
}

/** ' (the file was written by FHIRsmith 1.2.0)', or '' when the file doesn't say */
const byVersion = (version) => (version ? ` (the file was written by FHIRsmith ${version})` : '');

/** the message for a file written before this revision (or before a change within it that a reader refuses) */
function earlierImporter(name, what, version) {
  return `${name}: a terminology file written by an earlier version of the importers (${what}); re-import it from the release with tx-import${byVersion(version)}`;
}

function beforeRevision(name, version) {
  return `${name}: a terminology file written before the fhir-reading revision; re-import it with the importers (tx-import), or upgrade it${byVersion(version)}`;
}

/**
 * Check a file's meta and return the values of the keys this reader knows, defaults filled in.
 * Throws, naming key and value, on a malformed value of a known key, on a key of an earlier
 * revision, on a required feature this reader does not know, and on a file without fhir-reading.
 * @param {Map<string,string>|Iterable<[string,string]>} meta the rows of the table
 * @param {string} file the file's name, for messages
 * @param {object} [opts] { writer: true: the builder's check (a key it does not know is an error);
 *   writtenBy: the FHIRsmith release that wrote the file (writtenBy(db)), quoted when it is refused }
 * @returns {{values: Map<string, *>, requires: string[], ignored: string[], get: function(string): *,
 *   compatibility: object}}
 */
function readMeta(meta, file, opts = {}) {
  const name = typeof file === 'string' ? file : 'the file';
  const rows = [...meta];
  // the revision first: a file of an earlier revision is named as such, whatever else it holds
  const req = rows.find(([k]) => k === 'requires');
  let requires = [];
  if (req) {
    try { requires = JSON.parse(req[1]); } catch (e) { throw new Error(`${name}: meta requires = ${String(req[1]).slice(0, 200)} is not JSON`); }
    if (!KEYS.requires.check(requires)) throw new Error(`${name}: meta requires = ${String(req[1]).slice(0, 200)} is not a value this server knows`);
  }
  for (const f of requires) {
    if (!KNOWN_FEATURES.includes(f)) throw new Error(`${name} requires the feature ${f}, which this server does not know (it knows ${KNOWN_FEATURES.join(', ')})`);
  }
  if (!requires.includes(REVISION) || !requires.includes('identifier-text')) throw new Error(beforeRevision(name, opts.writtenBy));
  const values = new Map();
  const ignored = [];
  for (const [key, raw] of rows) {
    if (isProvenance(key)) continue;
    if (key.startsWith('behaviour.') || REMOVED_KEYS.includes(key)) {
      throw new Error(`${name}: meta ${key} is a key of an earlier revision, which a file that requires fhir-reading must not have`);
    }
    const spec = specOf(key);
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
    // a message's text where this revision has its id: written before it
    if (key === 'compatibility' && isPlainObject(v) && REMOVED_COMPATIBILITY.some((m) => Object.prototype.hasOwnProperty.call(v, m))) {
      throw new Error(beforeRevision(name, opts.writtenBy));
    }
    if (key === 'compatibility' && isPlainObject(v)) {
      const retired = RETIRED_COMPATIBILITY.find((m) => Object.prototype.hasOwnProperty.call(v, m));
      if (retired !== undefined) {
        throw new Error(earlierImporter(name, `its meta compatibility has ${retired}, which this server no longer reads`, opts.writtenBy));
      }
    }
    if (!spec.check(v)) {
      // a compatibility value: which member (the text may be longer than the message shows)
      const bad = key === 'compatibility' && isPlainObject(v)
        ? Object.keys(v).find((m) => !Object.prototype.hasOwnProperty.call(COMPATIBILITY, m) || !COMPATIBILITY[m](v[m])) : undefined;
      const which = bad === undefined ? '' : Object.prototype.hasOwnProperty.call(COMPATIBILITY, bad)
        ? ` (member ${bad} has a value this server does not know)` : ` (member ${bad} is not one this server knows)`;
      throw new Error(`${name}: meta ${key} = ${raw.slice(0, 200)} is not a value this server knows${which}`);
    }
    values.set(key, v);
  }
  const get = (key) => (values.has(key) ? values.get(key) : KEYS[key].default);
  // the template grammar form needs a grammar
  if (get('implicitValueSets').some((t) => t.grammar !== undefined) && get('grammar') == null) {
    throw new Error(`${name}: meta implicitValueSets has a grammar template, but the file has no grammar`);
  }
  const compatibility = Object.freeze({ ...COMPATIBILITY_DEFAULTS, ...get('compatibility') });
  // a message the file names is one of this server's (translations/Messages.properties)
  for (const m of MESSAGE_REFS) {
    const ref = compatibility[m];
    if (ref && englishMessage(ref.id) === ref.id) {
      // (a message this server had and has dropped, most likely: FILTER_CODE_NOT_VALID in LOINC files)
      throw new Error(`${name}: meta compatibility ${m} names the message ${ref.id}, which this server's translations do not have: `
        + `if the file was written by an earlier version of the importers, re-import it from the release with tx-import${byVersion(opts.writtenBy)}`);
    }
  }
  return { values, requires, ignored, get, compatibility };
}

/** an order member with its default, as a list of words */
function orderOf(order, member) {
  return (order && order[member]) || ORDER_WORDS[member].default;
}

module.exports = {
  readMeta, writtenBy, orderOf, KEYS, KNOWN_FEATURES, WRITTEN_FEATURES, FILTER_OPERATORS, FILTER_ROW_OPERATORS, STATUS_MEANINGS, ORDER_WORDS,
  COMPATIBILITY, COMPATIBILITY_DEFAULTS, REMOVED_KEYS, REMOVED_COMPATIBILITY, RETIRED_COMPATIBILITY, MESSAGE_PARAMS, MESSAGE_REFS, FORMAT, REVISION,
};
