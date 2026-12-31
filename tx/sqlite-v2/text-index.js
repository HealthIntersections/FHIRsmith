'use strict';
// $expand filter= (a text filter): one procedure for every file, with the parameters of meta
// `search` (README.md "search"), over the rules of tx/library/text-match.js (TextQuery):
//
//   1. the query's words (TextQuery.tokens) in the search language (the provider chooses it);
//   2. the names: the texts meta search.names selects (the display, and the items it names);
//   3. the candidates: the listed concepts (not unlisted), the active ones with candidates.active,
//      those with a literal of candidates.hasLiteral.property whose value is not in its `except`;
//   4. a name scores TextQuery.nameRank of the name as stored (nameScore as-written) or of its
//      distinct words (distinct-words, as a database text index holds them); a concept its best
//      name's; with shortlist n, a one-word query scores only the candidates with the fewest
//      distinct words (the n-th smallest count and below; at least 10), the others follow with 0;
//   5. codes: the query as a code prefix (codeMatch text-prefix: TextQuery.codeRanges and
//      codeRank) or as a number prefix (number-prefix: the codes of digits whose value starts with
//      the query's digits); codeHits merged (by score with the names) or first (before them);
//   6. hits by score, then meta order.searchTies.
//
// The searches are generators with a bare yield at their pause points (engine/evaluate.js):
// ranking a broad filter's names takes seconds (most of it stemming, in TextQuery.nameRank).
//
// Which concepts have a name with a word is a word index, one per language (primary subtag) of the
// names: ix_word(lang, word, stem, ids), every word (text-match words: folded letters, marks and
// digits) with its stem in that language and the concepts that have it (portable Roaring bitmap of
// concept ids), and where search.shortlist is set the row with word '', the distinct words of each
// concept (unsigned 16-bit little-endian by concept id). A filter word matches the words it is the
// start of and those with its stem, a single letter or digit only itself.
//
// The index builder writes it (tx/importers/sqlite-v2/indexes.js), with meta 'ix.ix_word.format'
// naming the rules it was made by (FORMAT) and 'ix.ix_word.stemmers' the stemmer of each language. A
// file without one made by these rules has it built in memory on the first search; so does each
// language whose stemmer is not this server's (usableLanguages).

const { RoaringBitmap32 } = require('roaring-js');
const { TextQuery, words: textWords, stem: stemOf, languageOf, stemmerName } = require('../library/text-match');

const FORMAT = 'text-match/1';
// the searches a file keeps (cached): the last 1,024, in 8 MB at most (a search is 1-50 KB; 183
// KB for LOINC "blood"). tx.fhir.org, 2026-12: it kept 8, and a LOINC type-ahead client sent 20,000
// searches a day in bursts of 100 over 60-70 filters; 8 answered 16% of them, 256 would answer 66%
const SEARCH_CACHE = 1024;
const SEARCH_CACHE_BYTES = 8 * 1024 * 1024;
// pause points (evaluate.js runAsync): concepts whose names are read and ranked per statement,
// and comparisons per sort step
const NAMES_CHUNK = 500;
const SORT_CHUNK = 20000;
// a search word's concepts: the index words it starts (a prefix: 'no' is 816 words in SNOMED CT,
// 34,000 concepts), unioned this many at a time with a pause between; and the sets of words with
// many concepts, kept (by the index, with the store) for the next search that has the word - a
// burst of type-ahead searches ('no known allergies to medication', 'no allergy noted', ...)
// built the same sets for 'no' and 'to' hundreds of times, each in one step (tx.fhir.org, 2026-12)
const WORDS_CHUNK = 200;
const TOKEN_CACHE = 256;
const TOKEN_CACHE_BYTES = 8 * 1024 * 1024;
const TOKEN_CACHE_MIN = 2000;
const MAX = '\u{10FFFF}';

function primaryLanguage(code, defLang) {
  return languageOf(code || null, defLang || 'en');
}

// ---- order of hits with equal score ------------------------------------------------------------

const ROOT_COLLATOR = new Intl.Collator('und');

/** a code as an unsigned integer (README.md "order", code-number): its leading digits without leading zeros */
function codeNumberKey(code) {
  const m = /^[0-9]*/.exec(String(code))[0].replace(/^0+/, '');
  return m || '0';
}

/** code-number order: shorter canonical digit strings first, then binary text */
function cmpCodeNumber(x, y) {
  const a = codeNumberKey(x), b = codeNumberKey(y);
  return (a.length - b.length) || cmpBinary(a, b);
}

/**
 * Comparator for text-search hits of equal score (meta order.searchTies, README.md "order"):
 * the words compared left to right, then the concept id. Used directly inside sortG so comparisons
 * yield cooperatively and only run on actual score ties.
 */
function tieComparator(store, ids, stats) {
  return runSync(tieComparatorG(store, ids, stats));
}

// the hits' concept rows read at a time, for tieComparatorG: a short filter ("de") has tens of
// thousands of hits, whose rows took 3 s in one statement on tx.fhir.org (2026-12)
const TIE_ROWS_CHUNK = 5000;

/** tieComparator, reading the hits' rows TIE_ROWS_CHUNK at a time with a pause between */
function* tieComparatorG(store, ids, stats) {
  const words = store.orderWords('searchTies');
  if (words.length === 1 && words[0] === 'id') return (a, b) => a - b;
  if (words.length === 1 && words[0] === 'stored') {
    const rank = store.rankOrdinal();
    return (a, b) => rank(a) - rank(b);
  }
  const needRows = words.some((w) => w === 'code' || w === 'code-number' || w === 'display');
  let rows = null;
  if (needRows) {
    const all = Array.from(ids);
    rows = new Map();
    for (let i = 0; i < all.length; i += TIE_ROWS_CHUNK) {
      if (i) yield;
      for (const [id, r] of store.conceptRows(all.slice(i, i + TIE_ROWS_CHUNK), stats)) rows.set(id, r);
    }
  }
  const rank = words.includes('stored') ? store.rankOrdinal() : null;
  const col = (id, c) => String((rows.get(id) || {})[c] ?? '');
  const cmps = words.map((w) => {
    switch (w) {
      case 'id': return (a, b) => a - b;
      case 'stored': return (a, b) => rank(a) - rank(b);
      case 'code': return (a, b) => cmpBinary(col(a, 'code'), col(b, 'code'));
      case 'code-number': {
        // each code's key once, not two regular expressions a comparison (a broad search under
        // << 404684003 sorts 22,500 hits: 340,000 comparisons)
        const keys = new Map();
        const key = (id) => {
          let k = keys.get(id);
          if (k === undefined) keys.set(id, k = codeNumberKey(col(id, 'code')));
          return k;
        };
        return (a, b) => {
          const x = key(a), y = key(b);
          return (x.length - y.length) || cmpBinary(x, y);
        };
      }
      case 'display': return (a, b) => ROOT_COLLATOR.compare(col(a, 'display'), col(b, 'display'));
      default: throw new Error(`order.searchTies word ${w}`);
    }
  });
  return (a, b) => { for (const c of cmps) { const r = c(a, b); if (r) return r; } return a - b; };
}

/**
 * The order of text-search hits of equal score (meta order.searchTies, README.md "order"), as an
 * ordinal over the hits: the words compared left to right, then the concept id
 */
function tieOrdinal(store, ids, stats) {
  const words = store.orderWords('searchTies');
  if (words.length === 1 && words[0] === 'id') return (id) => id;
  if (words.length === 1 && words[0] === 'stored') return store.rankOrdinal();
  const cmp = tieComparator(store, ids, stats);
  const pos = new Map([...ids].sort(cmp).map((id, i) => [id, i]));
  return (id) => pos.get(id) ?? Infinity;
}

// ---- the names ------------------------------------------------------------------------------

/**
 * The names a file's text search reads (meta search.names, README.md "search"), or null: a file
 * without search has no text search
 */
function searchNamesSelection(store) {
  return store.search ? (store.search.names || {}) : null;
}

/**
 * The selection as SQL over item and concept: { display: [lang] | null, items: {where, params,
 * lang} | null }
 */
function selectionPlan(store, names) {
  if (store._namesPlan && store._namesPlan.names === names) return store._namesPlan;
  const plan = { names, display: null, items: null };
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
  }
  store._namesPlan = plan;
  return plan;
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
    for (const [id, language, term] of store.stmt(`SELECT concept_id, language, text FROM main.item WHERE concept_id IN (SELECT value FROM json_each(?)) AND ${plan.items.where} ORDER BY id`).raw().iterate(j)) {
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
    return runSync(this.conceptsForG(lang, token, stats));
  }

  /** conceptsFor, a piece at a time (a bare yield between the pieces) */
  * conceptsForG(lang, token, stats) {
    const rows = token.whole
      ? this.store.stmt('SELECT ids FROM main.ix_word WHERE lang = ? AND word = ?').pluck().all(lang, token.word)
      : this.store.stmt(`SELECT ids FROM main.ix_word WHERE lang = @lang AND word >= @w AND word < @hi
          UNION ALL SELECT ids FROM main.ix_word WHERE lang = @lang AND stem = @stem AND word <> '' AND NOT (word >= @w AND word < @hi)`)
        .pluck().all({ lang, w: token.word, hi: token.word + MAX, stem: token.stem });
    if (stats) { stats.statements++; stats.rows += rows.length; }
    if (rows.length === 0) return new RoaringBitmap32();
    if (rows.length === 1) return RoaringBitmap32.deserialize(rows[0], 'portable');
    const parts = [];
    for (let i = 0; i < rows.length; i += WORDS_CHUNK) {
      if (i) yield;
      // orMany: a quarter of the time of adding them in one at a time
      parts.push(RoaringBitmap32.orMany(rows.slice(i, i + WORDS_CHUNK).map((b) => RoaringBitmap32.deserialize(b, 'portable'))));
    }
    return parts.length === 1 ? parts[0] : RoaringBitmap32.orMany(parts);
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
  if (raw == null || !store.search) return new Set();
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
  * conceptsForG(lang, token, stats) {
    const of = this._of(lang);
    return of.conceptsForG ? yield* of.conceptsForG(lang, token, stats) : of.conceptsFor(lang, token, stats);
  }
  bytes() { return this.stored.bytes() + this.memory.bytes(); }
  close() {}
}

/** the file's index: stored in the file (per language, where this server reproduces its stems), else built in memory now */
function textIndexOf(store) {
  if (store._textIndexOf) return store._textIndexOf;
  const counting = !!(store.search && store.search.shortlist);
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

/**
 * A token's concepts (index.conceptsFor), from the index's cache of the big ones (TOKEN_CACHE):
 * a set of its own, which the caller may change
 */
function* tokenConcepts(index, lang, token, stats) {
  const cache = index._tokenCache || (index._tokenCache = new Map());
  const key = lang + '\u0000' + (token.whole ? '=' : '<') + token.word + '\u0000' + token.stem;
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit.bm.clone();
  }
  const bm = index.conceptsForG ? yield* index.conceptsForG(lang, token, stats) : index.conceptsFor(lang, token, stats);
  if (bm.size >= TOKEN_CACHE_MIN && !cache.has(key)) {
    const bytes = bm.getSerializationSizeInBytes('portable');
    if (bytes <= TOKEN_CACHE_BYTES) {
      cache.set(key, { bm: bm.clone(), bytes });
      index._tokenCacheBytes = (index._tokenCacheBytes || 0) + bytes;
      while (cache.size > TOKEN_CACHE || index._tokenCacheBytes > TOKEN_CACHE_BYTES) {
        const [oldest, entry] = cache.entries().next().value;
        cache.delete(oldest);
        index._tokenCacheBytes -= entry.bytes;
      }
    }
  }
  return bm;
}

/** the concepts with a word for each token (before checking that they are in one name) */
function* candidates(index, lang, tokens, stats) {
  let bm = null;
  for (let i = 0; i < tokens.length && (!bm || bm.size); i++) {
    if (i) yield;
    const t = yield* tokenConcepts(index, lang, tokens[i], stats);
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
    return hit.result;
  }
  const result = yield* fn();
  if (cache.has(key)) return result; // another request kept it while this one worked
  const bytes = searchBytes(result);
  if (bytes > SEARCH_CACHE_BYTES) return result;
  cache.set(key, { result, bytes });
  store._textSearchBytes = (store._textSearchBytes || 0) + bytes;
  while (cache.size > SEARCH_CACHE || store._textSearchBytes > SEARCH_CACHE_BYTES) {
    const [oldest, entry] = cache.entries().next().value;
    cache.delete(oldest);
    store._textSearchBytes -= entry.bytes;
  }
  return result;
}

/** about the memory a kept search takes */
function searchBytes(result) {
  if (!result) return 64;
  return 64 + (result.ids ? result.ids.byteLength : 0) + (result.bm ? result.bm.getSerializationSizeInBytes('portable') : 0);
}

/** the concepts whose code is in one of the ranges [low, high): [id, code] in code order */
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
  return rows;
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

// ---- the search -------------------------------------------------------------------------------

/**
 * Codes of digits whose value starts with the query's digits (codeMatch number-prefix): for each
 * length L from the query's length to 18, the codes in [p * 10^(L - n), (p + 1) * 10^(L - n)) for the
 * query's value p: for digits without a leading zero, the codes that start with them; with leading
 * zeros, those that start with p's digits and have at most 18 - n + (p's length) digits (p = 0:
 * every code of at most 18 - n digits). The concept itself first, then by code-number.
 */
function* numberPrefixCodesG(store, q, cands, stats) {
  if (!/^[0-9]{1,18}$/.test(q.code)) return [];
  const n = q.code.length;
  const p = BigInt(q.code);
  const digits = p === 0n ? '' : p.toString();
  const maxLen = 18 - n + digits.length;
  if (maxLen <= 0) return [];
  const rows = digits ? store.codesInRange(digits, digits + MAX) : store.codesUpToLength(maxLen);
  if (stats) { stats.statements++; stats.rows += rows.length; }
  const found = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if ((!cands || cands.has(r[0])) && r[1].length <= maxLen && /^[1-9][0-9]*$/.test(r[1])) found.push(r);
    if ((i & 8191) === 8191) yield;
  }
  const cmp = (a, b) => (a[1] === q.code ? 0 : 1) - (b[1] === q.code ? 0 : 1) || a[1].length - b[1].length || cmpBinary(a[1], b[1]);
  const sorted = yield* sortG(found, cmp);
  return sorted.map((r) => r[0]);
}

/**
 * The concepts that may be hits (README.md "search", candidates): the listed concepts, the active
 * ones with candidates.active, those with a literal of hasLiteral.property whose value is not in
 * `except`; null: every concept
 */
function searchCandidates(store, stats) {
  if (store._searchCands !== undefined) return store._searchCands;
  const c = (store.search && store.search.candidates) || {};
  let bm = store.listed(stats);
  const and = (x) => { bm = bm ? RoaringBitmap32.and(bm, x) : x.clone(); };
  if (c.active) and(store.active(stats));
  if (c.hasLiteral) {
    const { KIND } = require('./store');
    const d = store.catalog.get(c.hasLiteral.property);
    const has = new RoaringBitmap32();
    if (d) {
      const except = new Set(c.hasLiteral.except || []);
      for (const r of store.propValues(d.id, stats)) if (!except.has(String(r.value))) has.orInPlace(store.getSet(KIND.prop, d.id, r.value, stats));
    }
    and(has);
  }
  store._searchCands = bm;
  return bm;
}

/**
 * The concepts a text filter matches, best first (README.md "search").
 * @param {string} lang the search language (primary subtag)
 * @returns {{bm: RoaringBitmap32, ids: Uint32Array}}
 */
function* searchG(store, text, lang, stats = null) {
  const sp = store.search;
  if (!sp) throw new Error(`${store.file}: no text search`);
  return yield* cached(store, lang + '\u0000' + text, function* () {
    const q = new TextQuery(text);
    const cands = searchCandidates(store, stats);
    const tokens = q.tokens(lang);
    // name scores; the shortlist's tail (score 0, after the scored names)
    const named = new Map();
    let tail = [];
    if (tokens.length) {
      const index = textIndexOf(store);
      if (index.langs.has(lang)) {
        const bm = yield* candidates(index, lang, tokens, stats);
        if (cands) bm.andInPlace(cands);
        const asWritten = sp.nameScore === 'as-written';
        const rate = function* (ids) {
          const best = new Map();
          yield* namesOfG(store, ids, stats, (id, l, term) => {
            if (l !== lang) return;
            const r = q.nameRank(asWritten ? term : indexedName(term), lang);
            if (r > (best.get(id) ?? 0)) best.set(id, r);
          });
          return best;
        };
        const ids = Array.from(bm.toUint32Array());
        yield;
        if (sp.shortlist && tokens.length === 1) {
          // the candidates with the fewest distinct words: the n-th smallest count and below
          const counts = index.counts(lang);
          const wc = (id) => counts[id] || 1;
          const byCount = new Map();
          for (const id of ids) { const c = wc(id); byCount.set(c, (byCount.get(c) || 0) + 1); }
          const distinct = [...byCount.keys()].sort((a, b) => a - b);
          let cutoff = distinct[distinct.length - 1];
          let running = 0;
          for (const c of distinct) {
            running += byCount.get(c);
            if (running >= sp.shortlist) { cutoff = c; break; }
          }
          const head = [];
          for (const id of ids) (wc(id) <= cutoff ? head : tail).push(id);
          const best = yield* rate(head);
          for (const id of head) named.set(id, Math.max(best.get(id) ?? 0, 10));
        } else {
          for (const [id, r] of yield* rate(ids)) if (r > 0) named.set(id, r);
        }
      }
    }
    // codes
    let codes; // [id, score, code] in their order
    if (sp.codeMatch === 'number-prefix') {
      codes = (yield* numberPrefixCodesG(store, q, cands, stats)).map((id) => [id, null, null]);
    } else {
      const rows = codesInRanges(store, q.codeRanges(text), stats).filter(([id]) => !cands || cands.has(id));
      codes = rows.map(([id, code]) => [id, q.codeRank(code), code]);
      for (const [id, v] of identifierCodes(store, q, text, stats)) if (!cands || cands.has(id)) codes.push([id, q.codeRank(v), null]);
    }
    yield;
    let out;
    if (sp.codeHits === 'first') {
      // code hits first: exact first, then by code-number; then the names
      if (sp.codeMatch !== 'number-prefix') {
        const missing = codes.filter(([, , code]) => code == null).map(([id]) => id);
        const crow = missing.length ? store.conceptRows(missing, stats) : null;
        const c = (entry) => entry[2] ?? ((crow && crow.get(entry[0])) || {}).code ?? '';
        codes.sort((a, b) => ((b[1] === 100) - (a[1] === 100)) || cmpCodeNumber(c(a), c(b)) || cmpBinary(c(a), c(b)));
      }
      const have = new Set(codes.map(([id]) => id));
      const head = [...named.keys()].filter((id) => !have.has(id));
      const tailFiltered = tail.filter((id) => !have.has(id));
      const tie = yield* tieComparatorG(store, [...head, ...tailFiltered], stats);
      const sorted = yield* sortG(head, (a, b) => (named.get(b) - named.get(a)) || tie(a, b));
      const rest = yield* sortG(tailFiltered, tie);
      out = [...new Set(codes.map(([id]) => id))].concat(sorted, rest);
    } else {
      // code hits scored with the names (the better of the two)
      const score = new Map(named);
      for (const [id, r] of codes) if (r != null && r > (score.get(id) ?? 0)) score.set(id, r);
      for (const id of tail) if (!score.has(id)) score.set(id, 0);
      const keys = [...score.keys()];
      const tie = yield* tieComparatorG(store, keys, stats);
      out = yield* sortG(keys, (a, b) => (score.get(b) - score.get(a)) || tie(a, b));
    }
    return { bm: new RoaringBitmap32(out), ids: Uint32Array.from(out) };
  });
}

/** identifiers accepted as codes (resolves > 0) that start with the query (codeMatch text-prefix): [[concept id, value]] */
function identifierCodes(store, q, text, stats) {
  if (!store.hasCodeIdentifiers) return [];
  const out = [];
  const seen = new Set();
  for (const [low, high] of q.codeRanges(text)) {
    for (const [id, v] of store.identifierCodesInRange(low, high)) if (!seen.has(id)) { seen.add(id); out.push([id, v]); }
  }
  if (stats) stats.statements++;
  return out;
}

/**
 * The languages the file has names in (primary subtags), once per file: from the stored index's
 * counts rows where it keeps them (one for every language of the names), else from the active items
 */
function textLanguages(store) {
  if (!store._textLangs) {
    const idx = store.textIndex();
    const stored = idx && store.search && store.search.shortlist ? idx.languages() : null;
    if (stored) store._textLangs = new Set(stored);
    else {
      const defLang = store.defaultLanguage || 'en';
      store._textLangs = new Set(store.activeLanguages().map((l) => primaryLanguage(l, defLang)));
    }
  }
  return store._textLangs;
}

// the sync API (runSync): the same search straight through
const search = (...a) => runSync(searchG(...a));

module.exports = {
  FORMAT, WordIndex, SplitTextIndex, eachSearchName, searchNamesOf, searchNamesSelection, searchCandidates,
  computeTextIndexFrom, textIndexOf, primaryLanguage, countsFromLE, countsToLE, usableLanguages,
  search, searchG, textLanguages, tieOrdinal, tieComparator, tieComparatorG, cmpCodeNumber, cmpBinary, sortG,
};
