'use strict';
// $expand filter= (a text filter) as the built-in providers answer it since #398: the rules of
// tx/library/text-match.js (TextQuery, the same code), and each provider's own choice of names,
// code match and order:
//
//   SNOMED CT (cs-snomed.js searchFilter, tx/sct/text-index.js rankMatches)
//     names: the concept's active descriptions in the search language. Codes: an identifier
//     that starts with the filter's digits (the concept itself 100, then the others, in
//     identifier order), first. Then the text matches: a filter of one word, the
//     RANK_REFINE_LIMIT concepts with the fewest distinct words (all of them tied at the cut)
//     by their best description (TextQuery.nameRank, at least 10), the rest in concept order; a
//     filter of several words, every concept with a description that has all of them, by its
//     best description. Ties by concept order.
//   LOINC (cs-loinc.js searchFilter with TextIndex, tx/importers/loinc-text-index.js)
//     names: in English the display and every English description, in another language its
//     descriptions; never RELATEDNAMES2. The codes in TextQuery.codeRanges (codeRank) and the
//     concepts with a name that ranks (TextQuery.nameRank of the name as the index holds it:
//     its distinct words, indexedName), each by its best; the best first (#399), then by display
//     (String.localeCompare), then the file's concept order (CodeKey).
//   RxNorm (cs-rxnorm.js #textSearchFilter and #rank, tx/importers/rxnorm-text-index.js)
//     names: every RXNORM atom of the concept, in English. A name match or a code in
//     TextQuery.codeRanges, among the concepts with an RXNCONSO atom other than SY; the best
//     first (nameRank of the best name, as for LOINC, or codeRank), then in RXCUI order (as text).
//
// The searches are generators with a bare yield at their pause points (engine/evaluate.js):
// ranking a broad filter's names takes seconds (most of it stemming, in TextQuery.nameRank), as
// in the built-in providers, which let other work run while they rank (bestRanks).
//   anything else (cs-cs.js searchFilter): see contentTextSearch.
//
// Which names a search reads is file data: meta ix.ix_word.names (searchNamesSelection; README.md
// "Word index"), the same selection for the stored index and one built in memory. Which concepts
// have a name with a word is a word index, one per language (primary subtag) of the names:
// ix_word(lang, word, stem, ids), every word (text-match words: folded letters, marks and digits)
// with its stem in that language and the concepts that have it (portable Roaring bitmap of concept
// ids), and where the selection says counts the row with word '', the distinct words of each
// concept (unsigned 16-bit little-endian by concept id). A filter word matches the words it is the start of and those
// with its stem, a single letter or digit only itself; a filter of several words is then checked
// name by name (TextQuery.nameMatches), as every word has to be in one name.
//
// The index builder writes it (tx/importers/sqlite-v2/indexes.js), with meta 'ix.ix_word.format'
// naming the rules it was made by (FORMAT) and 'ix.ix_word.stemmers' the stemmer of each language. A
// file without one made by these rules has it built in memory on the first search, as the built-in
// providers do; so does each language whose stemmer is not this server's (usableLanguages).

const { RoaringBitmap32 } = require('roaring');
const { TextQuery, words: textWords, stem: stemOf, languageOf, stemmerName } = require('../library/text-match');

const FORMAT = 'text-match/1';
const RANK_REFINE_LIMIT = 200;
const SEARCH_CACHE = 8;
// pause points (evaluate.js runAsync): concepts whose names are read and ranked per statement,
// comparisons per sort step, concepts rated, and concept rows read per statement (blockConcepts)
const NAMES_CHUNK = 500;
const SORT_CHUNK = 20000;
const RATE_CHUNK = 2000;
const ROW_CHUNK = 20000;
// blockConcepts yields this between its chunks, for rateConceptsG to pause at
const PAUSE = Symbol('pause');
const MAX = '\u{10FFFF}';

function primaryLanguage(code, defLang) {
  return languageOf(code || null, defLang || 'en');
}

// ---- the text searches a file may name ------------------------------------------------------

/**
 * The text searches, by the name a file gives them (meta behaviour.textSearch), each the ranking of
 * a FHIRsmith provider (see the top of this file): name -> the search mode store.searchText runs.
 * null: the generic search (cs-cs.js rules). A name not here refuses the file.
 */
const TEXT_SEARCHES = Object.freeze({
  snomed: 'designation', // shortlist by distinct-word count, best designation; active concepts
  loinc: 'display', // best name (or code range) per concept
  rxnorm: 'rxnorm', // best atom name or code, among concepts with a non-SY RXNCONSO atom
});

/**
 * The order of text-search hits of equal score (meta searchTieBreak; README.md "Order"), as an
 * ordinal over the hits: 'rank' the stored rank; 'display' the display (String.localeCompare), then
 * the stored rank; 'code' the code as binary text; 'code-length' the code's length, then the code as
 * binary text (numeric order for numeric codes); absent: concept id
 */
function tieOrdinal(store, ids, stats) {
  const kind = store.searchTieBreak;
  if (kind === 'rank') return store.rankOrdinal();
  if (kind !== 'display' && kind !== 'code' && kind !== 'code-length') return (id) => id;
  const rows = store.conceptRows(Array.from(ids), stats);
  const rank = store.rankOrdinal();
  const key = (id) => String((rows.get(id) || {})[kind === 'display' ? 'display' : 'code'] ?? '');
  const cmp = kind === 'display' ? (a, b) => key(a).localeCompare(key(b)) || rank(a) - rank(b)
    : kind === 'code-length' ? (a, b) => (key(a).length - key(b).length) || cmpBinary(key(a), key(b)) || a - b
      : (a, b) => cmpBinary(key(a), key(b)) || a - b;
  const pos = new Map([...ids].sort(cmp).map((id, i) => [id, i]));
  return (id) => pos.get(id) ?? Infinity;
}

/** the search mode for behaviour.textSearch (null: generic); throws for a name this server does not implement */
function textSearchMode(name, file) {
  if (name == null) return null;
  if (Object.prototype.hasOwnProperty.call(TEXT_SEARCHES, name)) return TEXT_SEARCHES[name];
  throw new Error(`${file}: its text search is ${name} (behaviour.textSearch), which this server does not implement`);
}

// ---- the names ------------------------------------------------------------------------------

/**
 * The names a file's text search reads (meta ix.ix_word.names, README.md "Word index"), or null: a
 * file that states none has no names to search (codes are still matched)
 */
function searchNamesSelection(store) {
  if (store._names === undefined) {
    const own = store.meta.get('ix.ix_word.names');
    store._names = own != null ? JSON.parse(own) : null;
  }
  return store._names;
}

/**
 * The selection as SQL over item and concept: { display: [lang] | null, items: {where, params,
 * lang} | null, conceptsWith: a bitmap of the concepts selected | null }
 */
function selectionPlan(store, names) {
  if (store._namesPlan && store._namesPlan.names === names) return store._namesPlan;
  const plan = { names, display: null, items: null, concepts: null };
  if (names && names.display) plan.display = primaryLanguage(names.display, 'en');
  const it = names && names.items;
  if (it) {
    const where = ['cs_id = ' + Number(store.csId)];
    if (it.active) where.push('active = 1');
    if (it.designations) where.push('(kind = 0 OR use_id IS NOT NULL)');
    const excluded = [];
    for (const code of it.excludeUses || []) for (const [id, u] of store.uses) if (u.code === code) excluded.push(id);
    if (excluded.length) where.push(`(use_id IS NULL OR use_id NOT IN (${excluded.map(Number).join(',')}))`);
    if (it.includeUses) {
      // only the items with one of these uses (null: an item without a use)
      const included = [];
      for (const code of it.includeUses) if (code != null) for (const [id, u] of store.uses) if (u.code === code) included.push(id);
      const any = [];
      if (included.length) any.push(`use_id IN (${included.map(Number).join(',')})`);
      if (it.includeUses.includes(null)) any.push('use_id IS NULL');
      where.push(any.length ? `(${any.join(' OR ')})` : '0');
    }
    plan.items = { where: where.join(' AND '), lang: it.language ? primaryLanguage(it.language, 'en') : null };
    if (it.conceptsWith) plan.concepts = conceptsWithProperty(store, it.conceptsWith);
  }
  store._namesPlan = plan;
  return plan;
}

/** the concepts with a row (active or not) of a property, as its catalog shape says; none if it is not in the catalog */
function conceptsWithProperty(store, code) {
  const bm = new RoaringBitmap32();
  const d = store.catalog.get(code);
  if (!d) return bm;
  const stored = (x) => (x.members ? x.members.flatMap(stored) : [x]);
  for (const p of stored(d)) {
    const tables = p.shape === 'link' ? ['link'] : p.shape === 'literal' ? ['literal'] : p.shape === 'both' ? ['link', 'literal']
      : p.shape === 'identifier' ? ['identifier'] : p.shape === 'record' ? ['record'] : [];
    for (const t of tables) {
      const col = t === 'record' ? 'relation_id' : 'property_id';
      bm.addMany(store.db.prepare(`SELECT DISTINCT subject_id FROM main.${t} WHERE ${col} = ? AND subject_id <= ?`).pluck().all(p.id, store.hi));
    }
  }
  return bm;
}

/**
 * fn(id, lang, term) for every name the file's text search reads (the selection), in concept order;
 * langs: only names in these languages (a Set), or all
 */
function eachSearchName(store, fn, langs = null) {
  const plan = selectionPlan(store, searchNamesSelection(store));
  const defLang = store.defaultLanguage || 'en';
  const want = (l) => !langs || langs.has(l);
  const parts = [];
  if (plan.display && want(plan.display)) parts.push("SELECT id, 0 AS k, NULL AS language, display FROM main.concept WHERE display IS NOT NULL AND display <> ''");
  if (plan.items && (!langs || !plan.items.lang || want(plan.items.lang))) parts.push(`SELECT concept_id, 1, language, text FROM main.item WHERE ${plan.items.where}`);
  if (!parts.length) return;
  const q = store.db.prepare(parts.join(' UNION ALL ') + ' ORDER BY 1, 2').raw();
  for (const [id, k, language, term] of q.iterate()) {
    let lang;
    if (k === 0) lang = plan.display;
    else {
      if (plan.concepts && !plan.concepts.has(id)) continue;
      lang = plan.items.lang || primaryLanguage(language, defLang);
    }
    if (want(lang)) fn(id, lang, term);
  }
}

/** fn(id, lang, term) for the names of some concepts the file's text search reads; the rows read */
function searchNamesOf(store, ids, fn) {
  const plan = selectionPlan(store, searchNamesSelection(store));
  const defLang = store.defaultLanguage || 'en';
  const j = JSON.stringify(ids);
  let rows = 0;
  if (plan.display) {
    for (const [id, display] of store.stmt("SELECT id, display FROM main.concept WHERE id IN (SELECT value FROM json_each(?)) AND display IS NOT NULL AND display <> ''").raw().iterate(j)) {
      rows++;
      fn(id, plan.display, display);
    }
  }
  if (plan.items) {
    const some = plan.concepts ? JSON.stringify(ids.filter((id) => plan.concepts.has(id))) : j;
    for (const [id, language, term] of store.stmt(`SELECT concept_id, language, text FROM main.item WHERE concept_id IN (SELECT value FROM json_each(?)) AND ${plan.items.where} ORDER BY id`).raw().iterate(some)) {
      rows++;
      fn(id, plan.items.lang || primaryLanguage(language, defLang), term);
    }
  }
  return rows;
}

/**
 * The index of a list of names: each(fn) calls fn(id, lang, term) in id order; counting: keep the
 * per-concept distinct-word counts.
 * @returns {Map<string, {words: Map<string, number[]>, counts: Uint16Array|null}>} by language
 */
function computeTextIndexFrom(each, counting, n) {
  const byLang = new Map();
  const of = (lang) => {
    let x = byLang.get(lang);
    if (!x) {
      x = { words: new Map(), counts: counting ? new Uint16Array(n + 1) : null };
      byLang.set(lang, x);
    }
    return x;
  };
  each((id, lang, term) => {
    const x = of(lang);
    for (const w of textWords(term)) {
      let list = x.words.get(w);
      if (!list) { list = []; x.words.set(w, list); }
      if (list[list.length - 1] !== id) {
        list.push(id);
        if (counting && x.counts[id] < 0xFFFF) x.counts[id]++;
      }
    }
  });
  return byLang;
}

/** the per-concept counts row (unsigned 16-bit, little-endian on every host) as a Uint16Array */
function countsFromLE(b) {
  const c = new Uint16Array(b.length >>> 1);
  for (let i = 0; i < c.length; i++) c[i] = b.readUInt16LE(i * 2);
  return c;
}

/** a Uint16Array of counts as the counts row stores it: little-endian */
function countsToLE(c) {
  const b = Buffer.alloc(c.length * 2);
  for (let i = 0; i < c.length; i++) b.writeUInt16LE(c[i], i * 2);
  return b;
}

// ---- reading the index ------------------------------------------------------------------------

/** the word index the index builder stored (ix_word) */
class WordIndex {
  constructor(store) {
    this.store = store;
    this.langs = new Set(store.db.prepare("SELECT DISTINCT lang FROM main.ix_word WHERE word <> ''").pluck().all());
    this._counts = new Map();
  }

  counts(lang) {
    let c = this._counts.get(lang);
    if (!c) {
      const b = this.store.stmt("SELECT ids FROM main.ix_word WHERE lang = ? AND word = ''").pluck().get(lang);
      c = b ? countsFromLE(b) : new Uint16Array(0);
      this._counts.set(lang, c);
    }
    return c;
  }

  /** the languages with per-concept counts (every language of the names, where counts are kept), or null */
  languages() {
    const l = this.store.db.prepare("SELECT lang FROM main.ix_word WHERE word = ''").pluck().all();
    return l.length ? l : null;
  }

  conceptsFor(lang, token, stats) {
    const rows = token.whole
      ? this.store.stmt('SELECT ids FROM main.ix_word WHERE lang = ? AND word = ?').pluck().all(lang, token.word)
      : this.store.stmt(`SELECT ids FROM main.ix_word WHERE lang = @lang AND word >= @w AND word < @hi
          UNION ALL SELECT ids FROM main.ix_word WHERE lang = @lang AND stem = @stem AND word <> '' AND NOT (word >= @w AND word < @hi)`)
        .pluck().all({ lang, w: token.word, hi: token.word + MAX, stem: token.stem });
    if (stats) { stats.statements++; stats.rows += rows.length; }
    const bm = new RoaringBitmap32();
    for (const b of rows) bm.orInPlace(RoaringBitmap32.deserialize(b, 'portable'));
    return bm;
  }

  bytes() {
    let n = 0;
    for (const c of this._counts.values()) n += c.byteLength;
    return n;
  }

  close() {}
}

/** a file without a stored index: built in memory on its first search, as the built-in providers do */
class MemoryTextIndex {
  constructor(byLang) {
    this.langs = new Set(byLang.keys());
    this._byLang = new Map();
    for (const [lang, x] of byLang) {
      const words = [...x.words.keys()].sort();
      const postings = words.map((w) => Uint32Array.from(x.words.get(w)));
      const stems = new Map();
      words.forEach((w, i) => {
        const s = stemOf(w, lang);
        if (!stems.has(s)) stems.set(s, []);
        stems.get(s).push(i);
      });
      this._byLang.set(lang, { words, postings, stems, counts: x.counts || new Uint16Array(0) });
    }
  }

  counts(lang) { const x = this._byLang.get(lang); return x ? x.counts : new Uint16Array(0); }

  conceptsFor(lang, token) {
    const x = this._byLang.get(lang);
    const bm = new RoaringBitmap32();
    if (!x) return bm;
    let lo = 0, hi = x.words.length;
    while (lo < hi) { const mid = (lo + hi) >>> 1; if (x.words[mid] < token.word) lo = mid + 1; else hi = mid; }
    const ids = new Set();
    if (token.whole) {
      if (lo < x.words.length && x.words[lo] === token.word) ids.add(lo);
    } else {
      for (let i = lo; i < x.words.length && x.words[i].startsWith(token.word); i++) ids.add(i);
      for (const i of x.stems.get(token.stem) || []) ids.add(i);
    }
    for (const i of ids) bm.addMany(x.postings[i]);
    return bm;
  }

  bytes() {
    let n = 0;
    for (const x of this._byLang.values()) {
      n += x.counts.byteLength;
      for (const p of x.postings) n += p.byteLength;
    }
    return n;
  }

  close() {}
}

/**
 * The languages of a stored word index whose stems this server reproduces: meta ix.ix_word.stemmers
 * names, for each language, the stemmer that made its stem column; a language whose stemmer is not
 * this server's (text-match.js stemmerName), or not named, is searched without the stored index
 */
function usableLanguages(store, stored) {
  const raw = store.meta.get('ix.ix_word.stemmers');
  if (raw == null || store.meta.get('ix.ix_word.names') == null) return new Set();
  const named = JSON.parse(raw);
  return new Set([...stored.langs].filter((l) => named[l] === stemmerName(l)));
}

/**
 * A stored index for the languages whose stemmer this server reproduces, and one built in memory
 * (from the same selection) for the others
 */
class SplitTextIndex {
  constructor(stored, memory, memLangs) {
    this.stored = stored;
    this.memory = memory;
    this.memLangs = memLangs;
    this.langs = new Set([...stored.langs, ...memory.langs]);
  }
  _of(lang) { return this.memLangs.has(lang) ? this.memory : this.stored; }
  counts(lang) { return this._of(lang).counts(lang); }
  languages() { return this.stored.languages(); }
  conceptsFor(lang, token, stats) { return this._of(lang).conceptsFor(lang, token, stats); }
  bytes() { return this.stored.bytes() + this.memory.bytes(); }
  close() {}
}

/** the file's index: stored in the file (per language, where this server reproduces its stems), else built in memory now */
function textIndexOf(store) {
  if (store._textIndexOf) return store._textIndexOf;
  const names = searchNamesSelection(store);
  const counting = !!(names && names.counts);
  const build = (langs) => new MemoryTextIndex(store.withoutMmap(() => computeTextIndexFrom((fn) => eachSearchName(store, fn, langs), counting, store.conceptCount)));
  const stored = store.textIndex();
  let index;
  if (!stored) index = build(null);
  else {
    const usable = usableLanguages(store, stored);
    const others = new Set([...stored.langs].filter((l) => !usable.has(l)));
    index = others.size ? new SplitTextIndex(stored, build(others), others) : stored;
  }
  store._textIndexOf = index;
  return index;
}

/** the concepts with a word for each token (before checking that they are in one name) */
function* candidates(index, lang, tokens, stats) {
  let bm = null;
  for (let i = 0; i < tokens.length && (!bm || bm.size); i++) {
    if (i) yield;
    const t = index.conceptsFor(lang, tokens[i], stats);
    bm = bm ? bm.andInPlace(t) : t;
  }
  return bm || new RoaringBitmap32();
}

/** fn(id, lang, term) for the names of some concepts the built-in provider searches (the store's searchNames) */
function namesOf(store, ids, stats, fn) {
  if (!ids.length) return;
  const rows = searchNamesOf(store, ids, fn);
  if (stats) { stats.statements++; stats.rows += rows; }
}

/**
 * namesOf for many concepts, NAMES_CHUNK at a time, pausing (a bare yield: evaluate.js runAsync)
 * between them: ranking a broad filter's names (TextQuery.nameRank, stemming each word) takes
 * seconds, as it does in the built-in providers (bestRanks, which lets other work run every 20 ms)
 */
function* namesOfG(store, ids, stats, fn) {
  for (let i = 0; i < ids.length; i += NAMES_CHUNK) {
    if (i) yield;
    namesOf(store, ids.slice(i, i + NAMES_CHUNK), stats, fn);
  }
}

/** the candidates with a name (in lang) that has every word of the filter */
function* inOneName(store, bm, q, lang, stats) {
  const ok = new RoaringBitmap32();
  yield* namesOfG(store, bm.toArray(), stats, (id, l, term) => {
    if (l === lang && !ok.has(id) && q.nameMatches(term, lang)) ok.add(id);
  });
  return ok;
}

/** a generator straight through (the sync API) */
function runSync(g) {
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

/**
 * A sort that pauses: merge sort (stable, as Array.prototype.sort), a bare yield every
 * SORT_CHUNK comparisons. A broad LOINC filter sorts ~100,000 matches by String.localeCompare
 */
function* sortG(arr, cmp) {
  let a = arr.slice();
  let b = new Array(a.length);
  let n = 0;
  for (let w = 1; w < a.length; w *= 2) {
    for (let lo = 0; lo < a.length; lo += 2 * w) {
      const mid = Math.min(lo + w, a.length);
      const hi = Math.min(lo + 2 * w, a.length);
      let i = lo, j = mid, k = lo;
      while (i < mid && j < hi) {
        b[k++] = cmp(a[j], a[i]) < 0 ? a[j++] : a[i++];
        if (++n % SORT_CHUNK === 0) yield;
      }
      while (i < mid) b[k++] = a[i++];
      while (j < hi) b[k++] = a[j++];
    }
    [a, b] = [b, a];
  }
  return a;
}

function* cached(store, key, fn) {
  const cache = store._textSearches || (store._textSearches = new Map());
  if (cache.has(key)) {
    const hit = cache.get(key);
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const result = yield* fn();
  cache.set(key, result);
  while (cache.size > SEARCH_CACHE) cache.delete(cache.keys().next().value);
  return result;
}

/** the concepts whose code is in one of the ranges [low, high): ids in code order */
function codesInRanges(store, ranges, stats) {
  if (!ranges.length) return [];
  const seen = new Set();
  const rows = [];
  for (const [low, high] of ranges) {
    for (const r of store.codesInRange(low, high)) {
      if (!seen.has(r[0])) { seen.add(r[0]); rows.push(r); }
    }
  }
  if (stats) { stats.statements += ranges.length; stats.rows += rows.length; }
  // binary order, as SQLite compares text: by UTF-8 bytes, which is code point order
  rows.sort((a, b) => cmpBinary(a[1], b[1]));
  return rows.map((r) => r[0]);
}

// SQLite's BINARY order (UTF-8 bytes, so code points); JavaScript's < is UTF-16 units, which is the
// same unless a string has a character outside the BMP
const ASTRAL = /[\uD800-\uDFFF]/;
function cmpBinary(x, y) {
  if (x === y) return 0;
  if (!ASTRAL.test(x) && !ASTRAL.test(y)) return x < y ? -1 : 1;
  return Buffer.compare(Buffer.from(x, 'utf8'), Buffer.from(y, 'utf8'));
}

/**
 * A name as a database text index holds it (text-match.js indexColumns: its distinct words, in
 * order), which is what cs-loinc.js and cs-rxnorm.js rank (bestRanks over the words column)
 */
function indexedName(term) {
  return [...new Set(textWords(term))].join(' ');
}

// ---- SNOMED CT --------------------------------------------------------------------------------

/**
 * cs-snomed.js #addCodeMatches: active concepts whose identifier starts with the filter's digits,
 * the concept itself first, then in identifier order. main takes the digits as a number p and
 * selects, for each identifier length L from the filter's length to 18, the identifiers in
 * [p * 10^(L - n), (p + 1) * 10^(L - n)): for digits without a leading zero, the identifiers that
 * start with them; with leading zeros, those that start with p's digits and have at most
 * 18 - n + (p's length) digits (p = 0: every identifier of at most 18 - n digits)
 */
function sctCodeMatches(store, q, active, stats) {
  if (!/^[0-9]{1,18}$/.test(q.code)) return [];
  const n = q.code.length;
  const p = BigInt(q.code);
  const digits = p === 0n ? '' : p.toString();
  const maxLen = 18 - n + digits.length;
  const rows = digits ? store.codesInRange(digits, digits + MAX) : store.codesUpToLength(maxLen);
  if (stats) { stats.statements++; stats.rows += rows.length; }
  const found = rows.filter(([id, code]) => active.has(id) && code.length <= maxLen && /^[1-9][0-9]*$/.test(code));
  // identifier order (as numbers: shorter first), the concept itself in front
  found.sort((a, b) => (a[1] === q.code ? 0 : 1) - (b[1] === q.code ? 0 : 1) || a[1].length - b[1].length || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  return found.map((r) => r[0]);
}

/**
 * The concepts a SNOMED CT text filter matches, and their order (see the top of this file).
 * @param {object} store Store of a SNOMED CT file
 * @param {string} text the filter
 * @param {string} lang the search language (primary subtag)
 * @param {function} ordinal concept id -> its place in the built-in concept order
 * @returns {{bm: RoaringBitmap32, ids: Uint32Array}} active matches; ids best first
 */
function* sctTextSearchG(store, text, lang, ordinal, stats = null) {
  return yield* cached(store, 'sct\u0000' + lang + '\u0000' + text, function* () {
    const q = new TextQuery(text);
    const tokens = q.tokens(lang);
    const active = store.active(stats);
    let ranked = [];
    if (tokens.length) {
      const index = textIndexOf(store);
      const bm = (yield* candidates(index, lang, tokens, stats)).andInPlace(active);
      // ties (and the shortlist's concept order) by meta searchTieBreak
      ordinal = tieOrdinal(store, bm.toArray(), stats);
      const kept = Array.from(bm.toUint32Array()).sort((a, b) => ordinal(a) - ordinal(b));
      yield;
      ranked = yield* rankSct(store, kept, ordinal, index.counts(lang), q, lang, tokens.length > 1, stats);
    }
    const codes = sctCodeMatches(store, q, active, stats);
    const ids = codes.length ? (() => { const have = new Set(codes); return codes.concat(ranked.filter((id) => !have.has(id))); })() : ranked;
    return { bm: new RoaringBitmap32(ids), ids: Uint32Array.from(ids) };
  });
}

/** tx/sct/text-index.js rankMatches; kept: the active candidates in concept order */
function* rankSct(store, kept, ordinal, counts, q, lang, several, stats) {
  if (!kept.length) return [];
  const rate = function* (ids) {
    const best = new Map(ids.map((id) => [id, 0]));
    yield* namesOfG(store, ids, stats, (id, l, term) => {
      if (l !== lang) return;
      const r = q.nameRank(term, lang);
      if (r > best.get(id)) best.set(id, r);
    });
    return best;
  };
  const byRank = (best) => (a, b) => best.get(b) - best.get(a) || ordinal(a) - ordinal(b);
  if (several) {
    // every word in one description: each candidate is rated, those without such a description dropped
    const best = yield* rate(kept);
    return yield* sortG(kept.filter((id) => best.get(id) > 0), byRank(best));
  }
  const wc = (id) => counts[id] || 1;
  const byCount = new Map();
  for (const id of kept) { const c = wc(id); byCount.set(c, (byCount.get(c) || 0) + 1); }
  const distinct = [...byCount.keys()].sort((a, b) => a - b);
  let cutoff = distinct[distinct.length - 1];
  let running = 0;
  for (const c of distinct) {
    running += byCount.get(c);
    if (running >= RANK_REFINE_LIMIT) { cutoff = c; break; }
  }
  const head = [], tail = [];
  for (const id of kept) (wc(id) <= cutoff ? head : tail).push(id);
  const best = yield* rate(head);
  for (const id of head) best.set(id, Math.max(best.get(id), 10));
  return head.sort(byRank(best)).concat(tail);
}

/**
 * The languages the file has active descriptions in (primary subtags), once per file. A stored
 * index has one count row for each of them (computeTextIndexFrom: every name eachSearchName lists, words
 * or none), so it answers at once; a file without one reads every description (0.1-0.3 s on a
 * national edition), which only a text or display regex filter asks for.
 */
function sctTextLanguages(store) {
  if (!store._textLangs) {
    const idx = store.textIndex();
    const stored = idx && searchNamesSelection(store) && searchNamesSelection(store).counts ? idx.languages() : null;
    if (stored) store._textLangs = new Set(stored);
    else {
      const defLang = store.defaultLanguage || 'en';
      store._textLangs = new Set(store.activeLanguages().map((l) => primaryLanguage(l, defLang)));
    }
  }
  return store._textLangs;
}

/**
 * RxNorm: the concepts cs-rxnorm.js's text search selects from, those with an RXNCONSO atom
 * (a SUPPRESS literal) of a term type other than SY
 */
function rxSearchable(store, stats) {
  if (!store._rxSearchable) {
    const { KIND } = require('./store');
    // the system's domain (behaviour.domain: RxNorm's RXNCONSO concepts), else the active concepts
    const tty = store.props.get('TTY');
    const bm = (store.domain(stats) || store.active(stats)).clone();
    if (tty) {
      const types = new RoaringBitmap32();
      for (const r of store.propValues(tty.id, stats)) if (r.value !== 'SY') types.orInPlace(store.getSet(KIND.prop, tty.id, r.value, stats));
      bm.andInPlace(types);
    }
    store._rxSearchable = bm;
  }
  return store._rxSearchable;
}

// ---- LOINC ------------------------------------------------------------------------------------

/**
 * The concepts a LOINC text filter matches, in the built-in provider's order (see the top).
 * @param {string} lang the search language (primary subtag)
 * @param {function} ordinal concept id -> the file's concept order (CodeKey)
 * @returns {{bm: RoaringBitmap32, ids: Uint32Array}}
 */
function* loincTextSearchG(store, text, lang, ordinal, stats = null) {
  return yield* cached(store, 'loinc\u0000' + lang + '\u0000' + text, function* () {
    const q = new TextQuery(text);
    const rank = new Map(); // concept -> rank (cs-loinc.js: codeRank, then a better nameRank)
    const codes = codesInRanges(store, q.codeRanges(text), stats);
    const codeRows = store.conceptRows(codes, stats);
    for (const id of codes) rank.set(id, q.codeRank(codeRows.get(id).code));
    const tokens = q.tokens(lang);
    if (tokens.length) {
      const index = textIndexOf(store);
      if (index.langs.has(lang)) {
        // every candidate's names in the search language, ranked as main ranks the TextIndex rows
        // that match (bestRanks over their words column); a candidate none of whose names ranks is
        // left out, as there
        const bm = yield* candidates(index, lang, tokens, stats);
        yield* namesOfG(store, bm.toArray(), stats, (id, l, term) => {
          if (l !== lang) return;
          const r = q.nameRank(indexedName(term), lang);
          if (r > (rank.get(id) ?? 0)) rank.set(id, r);
        });
      }
    }
    yield;
    // the best first; ties by meta searchTieBreak (LOINC files: display, as cs-loinc.js, then CodeKey)
    const ord = tieOrdinal(store, [...rank.keys()], stats);
    const ids = yield* sortG([...rank.keys()], (a, b) => (rank.get(b) - rank.get(a)) || ord(a) - ord(b));
    return { bm: new RoaringBitmap32(ids), ids: Uint32Array.from(ids) };
  });
}

// ---- RxNorm -----------------------------------------------------------------------------------

/**
 * RxNorm text filter as cs-rxnorm.js answers it (see the top).
 * @param {RoaringBitmap32} eligible the concepts with an RXNCONSO atom other than SY
 * @returns {{bm: RoaringBitmap32, ids: Uint32Array}} ids in RXCUI order (as text)
 */
function* rxTextSearchG(store, text, eligible, stats = null) {
  return yield* cached(store, 'rx\u0000' + text, function* () {
    const q = new TextQuery(text);
    const tokens = q.tokens('en');
    let bm = new RoaringBitmap32();
    if (tokens.length) {
      bm = (yield* candidates(textIndexOf(store), 'en', tokens, stats)).andInPlace(eligible);
      if (tokens.length > 1 && bm.size) bm = yield* inOneName(store, bm, q, 'en', stats);
    }
    const best = new Map(); // concept -> its best name's rank (bestRanks over RXNTEXT's words)
    if (tokens.length && bm.size) {
      yield* namesOfG(store, bm.toArray(), stats, (id, l, term) => {
        const r = q.nameRank(indexedName(term), 'en');
        if (r > (best.get(id) ?? 0)) best.set(id, r);
      });
    }
    for (const id of codesInRanges(store, q.codeRanges(text), stats)) if (eligible.has(id)) bm.add(id);
    yield;
    const rows = store.conceptRows(bm.toArray(), stats);
    const code = (id) => rows.get(id).code;
    const rank = new Map([...rows.keys()].map((id) => [id, Math.max(best.get(id) ?? 0, q.codeRank(code(id)))]));
    // cs-rxnorm.js #rank: the best first (nameRank or codeRank); ties by meta searchTieBreak (RxNorm
    // files: code, RXCUI order as text)
    const ord = tieOrdinal(store, bm.toArray(), stats);
    const ids = yield* sortG(bm.toArray(), (a, b) => (rank.get(b) - rank.get(a)) || ord(a) - ord(b));
    return { bm, ids: Uint32Array.from(ids) };
  });
}

// ---- other code systems (cs-cs.js) ------------------------------------------------------------

/**
 * cs-cs.js searchFilter: a concept's rating is its best name in the search language that has every
 * word of the filter (TextQuery.nameRank, less 10 for a designation that is not the display; at
 * least 1), or for a code that starts with the filter (TextQuery.codeRank: 100 the code, 90 a code it
 * starts), whichever is better; codes a supplement in use matches (and nothing else did) 10. In
 * rating order, ties in the code system's order.
 * @param {Iterable<{id, code, display, names: Array<[lang, text]>}>} concepts in the code system's order;
 *   names: the display (in the code system's language) and each designation (in its language or that one)
 * @param {TextQuery} q
 * @param {string} lang the search language (primary subtag)
 * @param {Set<string>} [supplementCodes]
 * @returns {Array<{id, rating, supplement?, code?}>} sorted; supplement: rated by supplementCodes alone
 */
function rateConcepts(concepts, q, lang, supplementCodes = null) {
  return runSync(rateConceptsG(concepts, q, lang, supplementCodes));
}

/** rateConcepts, pausing every RATE_CHUNK concepts; concepts may be a generator that pauses too */
function* rateConceptsG(concepts, q, lang, supplementCodes = null) {
  const hits = [];
  let n = 0;
  for (const c of concepts) {
    if (c === PAUSE) { yield; continue; }
    if (++n % RATE_CHUNK === 0) yield;
    let rating = 0;
    let named = false;
    for (const [l, t] of c.names) {
      if (l !== lang || !t) continue;
      const r = q.nameRank(t, lang);
      if (r > 0) {
        named = true;
        rating = Math.max(rating, r - (t === c.display ? 0 : 10));
      }
    }
    if (named) rating = Math.max(1, rating);
    const cr = q.codeRank(c.code);
    if (cr > 0) rating = Math.max(rating, cr);
    if (rating > 0) hits.push({ id: c.id, rating });
    else if (supplementCodes && supplementCodes.has(c.code)) hits.push({ id: c.id, rating: 10, supplement: true, code: c.code });
  }
  return yield* sortG(hits, (a, b) => b.rating - a.rating);
}

/** the concepts of a file, for rateConcepts: display and designations */
function* blockConcepts(store, csLang, stats) {
  const lang = primaryLanguage(csLang, 'en');
  // two statements read side by side: a better-sqlite3 iterator holds its connection, so the
  // designations are read whole first
  const desRows = store.blockDesignations();
  let di = 0;
  const des = { next: () => (di < desRows.length ? { done: false, value: desRows[di++] } : { done: true }) };
  let d = des.next();
  let rows = 0;
  // read in chunks (no statement iterator is held across a pause: evaluate.js)
  for (let from = store.lo; from <= store.hi; from += ROW_CHUNK) {
    if (from > store.lo) yield PAUSE;
  for (const [id, code, display] of store.blockConcepts(from, Math.min(from + ROW_CHUNK - 1, store.hi))) {
    rows++;
    const names = display ? [[lang, display]] : [];
    while (!d.done && d.value[0] < id) d = des.next();
    while (!d.done && d.value[0] === id) { rows++; names.push([primaryLanguage(d.value[1], lang), d.value[2]]); d = des.next(); }
    yield { id, code, display, names };
  }
  }
  if (stats) { stats.statements += 2; stats.rows += rows; }
}

/** any other code system: cs-cs.js's rules over its concepts (rateConcepts) */
function* genericTextSearchG(store, text, lang, csLang, stats = null, supplementCodes = null) {
  const run = function* () {
    let hits = yield* rateConceptsG(blockConcepts(store, csLang, stats), new TextQuery(text), lang, supplementCodes);
    // ties by meta searchTieBreak (absent: in concept id order, as rated)
    if (store.searchTieBreak != null) { const ord = tieOrdinal(store, hits.map((h) => h.id), stats); hits = yield* sortG(hits, (a, b) => b.rating - a.rating || ord(a.id) - ord(b.id)); }
    const ids = hits.map((h) => h.id);
    return { bm: new RoaringBitmap32(ids), ids: Uint32Array.from(ids) };
  };
  return supplementCodes && supplementCodes.size ? yield* run() : yield* cached(store, 'gen\u0000' + lang + '\u0000' + csLang + '\u0000' + text, run);
}

// the sync API (runSync): the same searches straight through
const sctTextSearch = (...a) => runSync(sctTextSearchG(...a));
const loincTextSearch = (...a) => runSync(loincTextSearchG(...a));
const rxTextSearch = (...a) => runSync(rxTextSearchG(...a));
const genericTextSearch = (...a) => runSync(genericTextSearchG(...a));

module.exports = {
  FORMAT, WordIndex, SplitTextIndex, TEXT_SEARCHES, textSearchMode, blockConcepts, eachSearchName, searchNamesOf, searchNamesSelection, rxSearchable,
  computeTextIndexFrom, textIndexOf, primaryLanguage, countsFromLE, countsToLE, usableLanguages,
  sctTextSearch, sctTextLanguages, loincTextSearch, rxTextSearch, genericTextSearch, rateConcepts,
  sctTextSearchG, loincTextSearchG, rxTextSearchG, genericTextSearchG
};
