'use strict';

// A literal property filter naming many values compiles to one 'sets' node, which the evaluator
// loads a piece at a time (tx.fhir.org, 2026-12: (392259005 OR ...) : * > #100 compiled to an OR of a
// set for each of thousands of drug strengths, loaded in one go before evaluating - 14 s unbroken)

const fs = require('fs');
const os = require('os');
const path = require('path');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const { Evaluator } = require('../../tx/sqlite-v2/engine/evaluate');
const { litSets } = require('../../tx/sqlite-v2/engine/compile');

const N = 1500;
const name = (i) => 'v' + String(i).padStart(4, '0');
let dir, store;

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-many-'));
  const b = new TerminologyBuilder(path.join(dir, 'cs.db'), { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: 'http://example.org/cs', version: '1' });
  b.reading({ filters: [{ code: 'colour', operators: ['=', 'in'], reads: 'colour' }] });
  const colour = b.property({ code: 'colour', shape: 'literal', fhirType: 'string' });
  for (let i = 0; i < N; i++) {
    const c = b.concept('c' + i, { active: true, display: 'concept ' + i });
    b.literal(c, colour, name(i % 1000)); // values 0..499 on two concepts each
  }
  b.finish();
  store = openStore(path.join(dir, 'cs.db'));
});
afterAll(() => {
  store.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

/** the codes a node selects, evaluated with pauses (as a request does) */
function codes(node) {
  const ev = new Evaluator(store);
  const g = ev.matG(node);
  let pauses = 0;
  let r = g.next();
  while (!r.done) { pauses++; r = g.next(); }
  const ids = [...r.value];
  const rows = store.conceptRows(ids);
  return { codes: ids.map((id) => rows.get(id).code).sort(), pauses };
}

function expected(values) {
  const want = new Set(values);
  const out = [];
  for (let i = 0; i < N; i++) if (want.has(name(i % 1000))) out.push('c' + i);
  return out.sort();
}

describe('sqlite-v2: a filter on many literal values', () => {
  test('more than 64 values make one node that lists them all; 64 or fewer stay an OR of sets', () => {
    const many = litSets(7, Array.from({ length: 65 }, (_, i) => i));
    expect(many.t).toBe('sets');
    expect(many.values).toHaveLength(65);
    const few = litSets(7, Array.from({ length: 64 }, (_, i) => i));
    expect(few.t).toBe('or');
    expect(few.items).toHaveLength(64);
  });

  test('the many-value node selects what an OR of the values\' sets selects, loaded 500 values at a time with a pause between', () => {
    const pid = store.catalog.get('colour').id;
    const stored = store.propValues(pid).map((r) => r.value);
    for (const values of [
      stored.filter((_, i) => i % 3 === 0).slice(0, 65),
      [...stored, 'not stored', 'nor this'], // 1000 stored values: two pieces
      stored.slice(300),
    ]) {
      const node = litSets(pid, values);
      expect(node.t).toBe('sets');
      const want = { t: 'or', items: values.map((value) => ({ t: 'set', kind: node.kind, pid, value })) };
      const got = codes(node);
      expect(got.codes).toEqual(codes(want).codes);
      expect(got.codes).toEqual(expected(values));
      expect(got.pauses).toBeGreaterThanOrEqual(Math.ceil(values.length / 500) - 1);
    }
  });
});
