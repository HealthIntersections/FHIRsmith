'use strict';

// A literal property filter with an `in` list compiles a value at a time (rowFilter), and each value
// read every stored value of the property again (store.propValues) and compared it with every one:
// 1,093 values of LOINC EXAMPLE_UNITS, 1,093 reads of 1,093 rows, 220 ms unbroken. The compiler
// reads a property's values once a request and looks values up (compile.js literalKeys, bothValues)

const fs = require('fs');
const os = require('os');
const path = require('path');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const { Engine } = require('../../tx/sqlite-v2/engine/engine');
const { Compiler } = require('../../tx/sqlite-v2/engine/compile');

const N = 600;
let dir, store;
// stored values that differ only in case ('Unit7' and 'UNIT7'), numbers as text, labels
const unit = (i) => (i % 5 === 0 ? 'UNIT' : 'Unit') + (i % 300);
const band = (i) => 'b' + (i % 40);
const label = (b) => 'Band ' + b.substring(1).padStart(2, '0');

beforeAll(() => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-literal-in-'));
  const b = new TerminologyBuilder(path.join(dir, 'cs.db'), { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: 'http://example.org/cs', version: '1' });
  b.reading({ filters: [
    { code: 'unit', operators: ['=', 'in', 'not-in'], reads: 'unit' },
    { code: 'unitExact', operators: ['=', 'in'], reads: 'unit', valueCase: 'exact' },
    { code: 'band', operators: ['=', 'in'], reads: 'band', valueAsDisplay: true },
  ] });
  const u = b.property({ code: 'unit', shape: 'literal', fhirType: 'string' });
  const bd = b.property({ code: 'band', shape: 'literal', fhirType: 'string' });
  for (let i = 0; i < N; i++) {
    const c = b.concept('c' + i, { active: true, display: 'concept ' + i });
    b.literal(c, u, unit(i));
    b.literal(c, bd, band(i));
  }
  for (let j = 0; j < 40; j++) b.valueLabel(bd, 'b' + j, label('b' + j));
  b.finish();
  store = openStore(path.join(dir, 'cs.db'));
});
afterAll(() => {
  store.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

function expand(property, op, values) {
  const c = new Compiler({ store, grammar: {} });
  const r = new Engine(store).run(c.selection([{ system: 'http://example.org/cs', filter: [{ property, op, value: values.join(',') }] }], [], false), { offset: 0, count: -1 });
  const ids = r.page(0, -1);
  const rows = store.conceptRows(ids);
  return ids.map((id) => rows.get(id).code).sort();
}

/** the concepts the old scan selected: every stored value compared with every value asked for */
function reference(field, values, { exact = false, labels = false } = {}) {
  const fold = (x) => String(x).toLowerCase();
  const out = [];
  for (let i = 0; i < N; i++) {
    const v = field === 'unit' ? unit(i) : band(i);
    const ok = values.some((w) => (exact ? v === w : fold(v) === fold(w)) || (labels && fold(label(v)) === fold(w)));
    if (ok) out.push('c' + i);
  }
  return out.sort();
}

describe('sqlite-v2: literal property filters with long in lists', () => {
  test('what the old scan of every stored value selected: any case, exact case, labels', () => {
    const many = Array.from({ length: 500 }, (_, i) => (i % 3 ? 'unit' : 'UNIT') + i); // 300 of them stored, in some case
    expect(expand('unit', 'in', many)).toEqual(reference('unit', many));
    expect(expand('unit', 'in', ['Unit7', 'unit7', 'nothing'])).toEqual(reference('unit', ['Unit7']));
    expect(expand('unitExact', 'in', many)).toEqual(reference('unit', many, { exact: true }));
    expect(expand('unitExact', 'in', ['UNIT5', 'Unit5', 'unit5'])).toEqual(reference('unit', ['UNIT5', 'Unit5'], { exact: true }));
    const bands = ['band 03', 'BAND 17', 'b21', 'Band 99', 'B5'];
    expect(expand('band', 'in', bands)).toEqual(reference('band', bands, { labels: true }));
    const notIn = expand('unit', 'not-in', many);
    expect(notIn).toEqual(Array.from({ length: N }, (_, i) => 'c' + i).filter((c) => !reference('unit', many).includes(c)).sort());
  });

  test('the property\'s stored values are read once for the whole list, not once a value', () => {
    const spy = jest.spyOn(store, 'propValues');
    try {
      expand('unit', 'in', Array.from({ length: 300 }, (_, i) => 'Unit' + i));
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockClear();
      expand('band', 'in', Array.from({ length: 40 }, (_, i) => label('b' + i)));
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
  });
});
