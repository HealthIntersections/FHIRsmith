'use strict';

// A search word's concepts (the stored index's words it starts) are unioned 200 words at a time with
// a pause between, and the big ones are kept for the next search with the word: a burst of type-ahead
// searches ('no known allergies to medication', 'no allergy noted', ...) built the sets for 'no'
// (816 words, 34,000 concepts in SNOMED CT) and 'to' hundreds of times, each in one step (2026-12)

const fs = require('fs');
const os = require('os');
const path = require('path');
const { RoaringBitmap32 } = require('roaring-js');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const ti = require('../../tx/sqlite-v2/text-index');
const { TextQuery } = require('../../tx/library/text-match');

const N = 2500;
const WORDS = 600;
let dir, S;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'text-index-words-'));
  const b = new TerminologyBuilder(path.join(dir, 'cs.db'), { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: 'http://example.org/cs', version: '1', defaultLanguage: 'en' });
  for (let i = 0; i < N; i++) {
    const text = `tok${String(i % WORDS).padStart(4, '0')} item${i}`;
    const c = b.concept('c' + i, { display: text });
    b.item(c, { language: 'en', text, preferred: true });
  }
  b.reading({ meta: { search: { names: { display: 'en' } } } });
  b.finish();
  S = openStore(path.join(dir, 'cs.db'));
});
afterAll(() => {
  S.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

const token = (w) => new TextQuery(w).tokens('en')[0];

/** the union as it was made before: every word's bitmap added in turn */
function reference(word) {
  const rows = S.db.prepare("SELECT ids FROM main.ix_word WHERE lang = 'en' AND word >= ? AND word < ?").pluck().all(word, word + '\u{10FFFF}');
  const bm = new RoaringBitmap32();
  for (const r of rows) bm.orInPlace(RoaringBitmap32.deserialize(r, 'portable'));
  return { bm, words: rows.length };
}

describe('text search: a word\'s concepts', () => {
  test('a prefix of 600 index words: the same concepts, unioned in pieces with pauses between', () => {
    const index = ti.textIndexOf(S);
    expect(index).toBeInstanceOf(ti.WordIndex);
    const ref = reference('tok');
    expect(ref.words).toBe(WORDS);
    const g = index.conceptsForG('en', token('tok'), null);
    let pauses = 0;
    let r = g.next();
    while (!r.done) { pauses++; r = g.next(); }
    expect(pauses).toBe(2); // 600 words, 200 at a time
    expect(r.value.toArray()).toEqual(ref.bm.toArray());
    expect(r.value.size).toBe(N);
    expect(index.conceptsFor('en', token('tok0001'), null).toArray()).toEqual(reference('tok0001').bm.toArray());
    expect(index.conceptsFor('en', token('zzz'), null).size).toBe(0);
  });

  test('a big set is kept: the next search with the word does not build it again, and changing what a search gets does not change it', () => {
    const index = ti.textIndexOf(S);
    index._tokenCache = null;
    index._tokenCacheBytes = 0;
    const built = jest.spyOn(index, 'conceptsForG');
    try {
      const codes = (text) => S.searchText(text, null, 'en').size;
      expect(codes('tok')).toBe(N);
      expect(built).toHaveBeenCalledTimes(1);
      // 'tok' first, then 'item1' intersected into it (andInPlace)
      expect(codes('tok item1')).toBeLessThan(N);
      expect(built).toHaveBeenCalledTimes(2); // item1 is its own word set
      expect(codes('tok item2')).toBeLessThan(N);
      expect(built.mock.calls.filter((c) => c[1].word === 'tok')).toHaveLength(1);
      // the kept set is whole
      expect(index._tokenCache.size).toBeGreaterThan(0);
      const kept = [...index._tokenCache.values()].find((e) => e.bm.size === N);
      expect(kept).toBeTruthy();
    } finally {
      built.mockRestore();
    }
  });
});
