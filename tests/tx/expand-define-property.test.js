/**
 * ValueSetExpander.defineProperty finds a property already on an entry through an index, not a
 * linear find: a concept with 100,000 values (LOINC Part LP432695-7's links, with property=*) made
 * it quadratic - 21-30 s blocks on tx.fhir.org (2026-12). The answers are the find's: the first
 * property with the code (and, repeatable, with that value, ===); a non-repeatable call sets the
 * value of the first
 */

const { ExpandWorker, ValueSetExpander } = require('../../tx/workers/expand');
const { OperationContext } = require('../../tx/operation-context');
const { Languages } = require('../../library/i18n/languages');
const { TxParameters } = require('../../tx/params');
const { TestUtilities } = require('../test-utilities');

const fakeLog = { info() {}, warn() {}, error() {}, debug() {} };

/** defineProperty as it was: a linear find */
function definePropertyLinear(contains, code, valueName, value, repeatable) {
  if (value === undefined || value == null) return;
  if (!contains.property) contains.property = [];
  let pdv = repeatable
    ? contains.property.find(t2 => t2.code == code && t2[valueName] === value)
    : contains.property.find(t2 => t2.code == code);
  if (!pdv) {
    pdv = {};
    contains.property.push(pdv);
    pdv.code = code;
  }
  pdv[valueName] = value;
}

describe('ValueSetExpander.defineProperty', () => {
  let expander;

  beforeAll(async () => {
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    const i18n = await TestUtilities.loadTranslations(langDefs);
    const langs = Languages.fromAcceptLanguage('en-US', langDefs, true);
    const op = new OperationContext(langs, i18n);
    const worker = new ExpandWorker(op, fakeLog, {}, langDefs, i18n, 1000, 50);
    const params = new TxParameters(langDefs, i18n, false);
    params.HTTPLanguages = langs;
    worker.params = params;
    expander = new ValueSetExpander(worker, params);
  });

  test('the same properties as the linear find, for any mix of calls', () => {
    // a seeded generator: the same calls each run
    let seed = 12345;
    const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
    const codes = ['parent', 'child', 'status', 'answer-list', 'CLASS'];
    const names = ['valueCode', 'valueString', 'valueCoding', 'valueInteger'];
    const shared = { system: 'http://loinc.org', code: 'LP1' };
    for (let round = 0; round < 50; round++) {
      const expansion = {};
      const a = { code: 'X' };
      const b = { code: 'X' };
      for (let i = 0; i < 400; i++) {
        const code = codes[rnd(codes.length)];
        const vn = names[rnd(names.length)];
        const r = rnd(10);
        const value = r === 0 ? null : r === 1 ? shared : vn === 'valueInteger' ? rnd(5) : 'v' + rnd(8);
        const repeatable = rnd(3) !== 0;
        expander.defineProperty(expansion, a, undefined, code, vn, value, repeatable);
        definePropertyLinear(b, code, vn, value, repeatable);
      }
      expect(a.property).toEqual(b.property);
      // the same objects where a value was shared (===, not a copy)
      a.property.forEach((p, i) => {
        for (const k of Object.keys(p)) if (typeof p[k] === 'object') expect(p[k]).toBe(b.property[i][k]);
      });
    }
  });

  test('properties added some other way are taken into account', () => {
    const c = { code: 'X', property: [{ code: 'child', valueCode: 'A' }] };
    expander.defineProperty({}, c, undefined, 'child', 'valueCode', 'A', true);
    expect(c.property).toEqual([{ code: 'child', valueCode: 'A' }]);
    c.property.push({ code: 'child', valueCode: 'B' });
    expander.defineProperty({}, c, undefined, 'child', 'valueCode', 'B', true);
    expander.defineProperty({}, c, undefined, 'child', 'valueCode', 'C', true);
    expect(c.property.map((p) => p.valueCode)).toEqual(['A', 'B', 'C']);
  });

  test('100,000 values of one property: quickly', () => {
    const c = { code: 'LP432695-7' };
    const expansion = {};
    const start = performance.now();
    for (let i = 0; i < 100000; i++) expander.defineProperty(expansion, c, undefined, 'child', 'valueCode', 'C' + i, true);
    for (let i = 0; i < 1000; i++) expander.defineProperty(expansion, c, undefined, 'child', 'valueCode', 'C' + i, true);
    expect(c.property.length).toBe(100000);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(expansion.property).toEqual([{ code: 'child' }]);
  });
});
