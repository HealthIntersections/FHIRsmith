'use strict';

// A code system's stored order arrays (rank, ids) are read on first use by one load, a block range at
// a time with a turn for the event loop between, which an evaluation waits for (orders.js readyG):
// OMOP's are 29 MB each, and the first $expand in each process read them in one statement, 1.5-2.7 s
// on tx.fhir.org (2026-12)

const fs = require('fs');
const os = require('os');
const path = require('path');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const { Engine } = require('../../tx/sqlite-v2/engine/engine');
const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
const { settings } = require('../../tx/sqlite-v2/settings');

const N = 5000; // five blocks of 1,024
let dir, file;
const before = settings.orderBlocksChunk;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-order-'));
  file = path.join(dir, 'cs.db');
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: 'http://example.org/cs', version: '1' });
  b.reading({ filters: [] });
  // codes whose text order is not their id order: c4999 ... c0 added, so 'c10' sorts before 'c9'
  for (let i = N - 1; i >= 0; i--) b.concept('c' + i, { active: true, display: 'concept ' + i });
  b.setMeta('derived-by-importer', [{ table: 'ix_order', name: 'rank' }, { table: 'ix_order', name: 'ids' }]);
  b.deriveIndexes((db, { n }) => {
    const { computeOrder } = require('../../tx/sqlite-v2/orders');
    const { writeOrderArray } = require('../../tx/importers/sqlite-v2/indexes');
    const order = computeOrder(db, 'rxnorm', n);
    db.exec('BEGIN');
    writeOrderArray(db, 'rank', order.rank);
    writeOrderArray(db, 'ids', order.ids);
    db.exec('COMMIT');
  });
  b.finish();
});
afterAll(() => {
  settings.orderBlocksChunk = before;
  fs.rmSync(dir, { recursive: true, force: true });
});
afterEach(() => { settings.orderBlocksChunk = before; });

/** drive a generator as runAsync does: waiting for what it yields that is a promise */
async function drive(g) {
  let pauses = 0, waits = 0;
  let r = g.next();
  while (!r.done) {
    if (r.value && typeof r.value.then === 'function') { waits++; await r.value; } else { pauses++; await new Promise((x) => setImmediate(x)); }
    r = g.next();
  }
  return { value: r.value, pauses, waits };
}

describe('sqlite-v2: the stored order arrays, loaded a piece at a time', () => {
  test('the load gives the arrays one read gives, a block at a time with turns between, shared by those who wait', async () => {
    settings.orderBlocksChunk = 1;
    const store = openStore(file);
    try {
      const whole = openStore(file);
      const { rank, ids } = whole.systemOrder();
      const expected = { rank: Array.from(rank), ids: Array.from(ids) };
      whole.close();

      const order = store.systemOrder();
      // the turns the event loop gets while the load runs: counted in the phase the load pauses in (setImmediate),
      // not by a timer, which never fires when the whole load takes less than a millisecond
      let turns = 0;
      let ticking = true;
      const tick = () => { turns++; if (ticking) setImmediate(tick); };
      setImmediate(tick);
      // two requests at once: one load
      const [a, b] = await Promise.all([drive(order.readyG(['rank', 'ids'])), drive(order.readyG(['rank', 'ids']))]);
      ticking = false;
      expect(a.waits).toBe(2);
      expect(b.waits).toBe(2);
      expect(Array.from(order.rank)).toEqual(expected.rank);
      expect(Array.from(order.ids)).toEqual(expected.ids);
      expect(turns).toBeGreaterThan(0);
      // read now: nothing to wait for
      const again = await drive(order.readyG(['rank', 'ids']));
      expect(again.waits).toBe(0);
    } finally {
      store.close();
    }
  });

  test('an expansion in the system order is the same, evaluated with pauses or straight through', async () => {
    const store = openStore(file);
    try {
      const sel = new Compiler({ store, grammar: {} }).selection([{ system: 'http://example.org/cs' }], [], false);
      const pause = async () => { await new Promise((x) => setImmediate(x)); };
      const r = await new Engine(store, { order: store.systemOrder() }).runAsync(sel, { offset: 0, count: 50, pause });
      const sync = openStore(file);
      const s = new Engine(sync, { order: sync.systemOrder() }).run(new Compiler({ store: sync, grammar: {} }).selection([{ system: 'http://example.org/cs' }], [], false), { offset: 0, count: 50 });
      const codes = (st, res) => { const rows = st.conceptRows(res.page(0, 50)); return res.page(0, 50).map((id) => rows.get(id).code); };
      expect(codes(store, r)).toEqual(codes(sync, s));
      expect(codes(store, r).slice(0, 4)).toEqual(['c0', 'c1', 'c10', 'c100']);
      sync.close();
    } finally {
      store.close();
    }
  });
});
