// The limit on a version's closure (modules.mappings.maxClosurePerConcept): a hierarchy whose
// closure would be too big (a long chain: n²/2 rows) isn't loaded, and nothing of its closure is
// written. Runs without MySQL: the store's database is a stand-in that counts what is written.

const { CodeSystemStore } = require('../../mappings/cs-store');

/** a store whose database counts the closure rows written, and whose versions are stand-ins */
function store(options) {
  const written = { closure: 0, discarded: [] };
  let nextId = 1;
  const q = {
    insertMany: async (table, columns, rows) => {
      if (table === 'cs_closure') {
        written.closure += rows.length;
      }
    },
    run: async () => {}
  };
  const s = new CodeSystemStore({ write: async (fn) => fn(q) }, options);
  s.startVersion = async () => ({ lineId: 1, versionId: 2 });
  s.writeConcepts = async (lineId, versionId, batch, ids) => {
    for (const c of batch) {
      ids.set(c.code, nextId++);
    }
    return batch.length;
  };
  s.refreshCurrent = async () => {};
  s.line = async () => ({ current_version_id: 2 });
  s.discardVersion = async (id) => {
    written.discarded.push(id);
  };
  return { s, written };
}

/** a source: n concepts, each the child of the one before (a chain), or all children of the first */
function source(n, shape) {
  const concepts = [];
  const edges = [];
  for (let i = 0; i < n; i++) {
    concepts.push({ code: `c${i}` });
    if (i > 0) {
      edges.push([`c${i}`, shape === 'chain' ? `c${i - 1}` : 'c0']);
    }
  }
  return {
    header: { isA: true },
    properties: [],
    concepts: () => [concepts],
    edges: () => [edges],
    closure: null
  };
}

describe('mappings: closure limit', () => {
  test('a chain whose closure is over the limit is not loaded, and none of its closure is written', async () => {
    // 2000 in a chain: 1,999,000 rows; the limit is the floor, a million
    const { s, written } = store();
    await expect(s.loadVersion(source(2000, 'chain'), {})).rejects.toThrow(/too big.*1,000,000 rows/);
    expect(written.closure).toBe(0);
    expect(written.discarded).toEqual([2]);
  });

  test('a hierarchy within the limit is loaded', async () => {
    const { s, written } = store();
    const r = await s.loadVersion(source(5000, 'flat'), {});
    expect(r.closure).toBe(4999);
    expect(written.closure).toBe(4999);
    expect(written.discarded).toEqual([]);
  });

  test('the limit: rows a concept, never below a million', () => {
    expect(new CodeSystemStore(null).closureLimit(10)).toBe(1000000);
    expect(new CodeSystemStore(null).closureLimit(50000)).toBe(5000000);
    expect(new CodeSystemStore(null, { maxClosurePerConcept: 30 }).closureLimit(100000)).toBe(3000000);
    expect(new CodeSystemStore(null, { maxClosurePerConcept: 'x' }).maxClosurePerConcept).toBe(100);
  });

  test('a closure the source gives (a terminology file) is stopped at the limit as it is written', async () => {
    const { s, written } = store();
    const src = source(10, 'flat');
    // more pairs than the floor allows, given in batches
    src.closure = function* () {
      for (let b = 0; b < 60; b++) {
        yield Array.from({ length: 20000 }, () => ['c0', 'c1']);
      }
    };
    await expect(s.loadVersion(src, {})).rejects.toThrow(/too big/);
    expect(written.closure).toBeLessThanOrEqual(1000000);
    expect(written.discarded).toEqual([2]);
  });
});
