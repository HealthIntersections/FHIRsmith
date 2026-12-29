'use strict';

// The order of text-search hits of equal score reads the hits' concept rows 5,000 at a time with a
// pause between (tx.fhir.org, 2026-12: "de" under a big hierarchy had tens of thousands of hits, and
// reading all their rows in one statement held the event loop for 3 s)

const { tieComparator, tieComparatorG } = require('../../tx/sqlite-v2/text-index');

const collator = new Intl.Collator('und');

/** a store whose ties are ordered by the given words, counting the rows it is asked for */
function fakeStore(words) {
  const calls = [];
  return {
    calls,
    orderWords: () => words,
    rankOrdinal: () => (id) => -id,
    conceptRows(ids) {
      calls.push(ids.length);
      return new Map(ids.map((id) => [id, { code: String((id * 7919) % 100003), display: 'name ' + ((id * 31) % 997) }]));
    },
  };
}

/** what the comparator did before: every row read at once */
function oneRead(store, ids) {
  const rows = store.conceptRows(Array.from(ids));
  const words = store.orderWords();
  return (a, b) => {
    for (const w of words) {
      const r = w === 'display' ? collator.compare(rows.get(a).display, rows.get(b).display)
        : w === 'code' ? (rows.get(a).code < rows.get(b).code ? -1 : rows.get(a).code > rows.get(b).code ? 1 : 0)
          : 0;
      if (r) return r;
    }
    return a - b;
  };
}

describe('text search tie order, rows read a piece at a time', () => {
  test('12,000 hits: three reads with pauses between, and the same order as one read', () => {
    const ids = Array.from({ length: 12000 }, (_, i) => 12000 - i);
    for (const words of [['display'], ['code'], ['display', 'code']]) {
      const S = fakeStore(words);
      const g = tieComparatorG(S, ids, null);
      let pauses = 0;
      let r = g.next();
      while (!r.done) { pauses++; r = g.next(); }
      expect(S.calls).toEqual([5000, 5000, 2000]);
      expect(pauses).toBe(2);
      const got = [...ids].sort(r.value);
      expect(got).toEqual([...ids].sort(oneRead(fakeStore(words), ids)));
      expect([...ids].sort(tieComparator(fakeStore(words), ids, null))).toEqual(got);
    }
  });

  test('orders that need no rows read none', () => {
    for (const words of [['id'], ['stored']]) {
      const S = fakeStore(words);
      const cmp = tieComparator(S, [3, 1, 2], null);
      expect(S.calls).toEqual([]);
      expect([3, 1, 2].sort(cmp)).toEqual(words[0] === 'id' ? [1, 2, 3] : [3, 2, 1]);
    }
  });
});
