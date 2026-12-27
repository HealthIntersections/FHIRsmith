'use strict';

// SNOMED CT ECL on a full edition: how long each of these expressions holds the event loop. It
// needs a full edition's sqlite-v2 file, so it only runs when ECL_STALL_DB names one (the
// International edition, or one that includes it):
//
//   ECL_STALL_DB=/path/to/sct_intl_20260701.db npx jest tests/tx/sqlite-v2-ecl-stall-probe.test.js
//
// ECL_STALL_MAX_MS is the longest stall allowed (150: the request pauses every 10 ms of compute, and
// a piece of work between two pauses should be a few tens of ms on a developer's machine;
// tx.fhir.org is several times slower). ECL_STALL_KNOWN=1 also runs the expressions known to stall
// (KNOWN, with what is known about each), which fail until they are fixed.
//
// tests/tx/sqlite-v2-ecl-stalls.test.js checks the same things on the test edition, by how the work
// is done rather than by the clock.

const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');

const DB = process.env.ECL_STALL_DB || null;
const MAX = Number(process.env.ECL_STALL_MAX_MS) || 150;
const FINDING = '22298006'; // Myocardial infarction: the code the membership checks ask about

const list = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(' ');
// ECL the engine hands to main's evaluator whole (a role group with a cardinality on its attribute)
const MAIN = '(< 404684003 : { [1..1] 363698007 = << 39057004 })';

// [expression, mode]: 'expand' (the filter's set, as $expand) or 'validate' (a membership check)
const CASES = [
  // hierarchy operators on a set
  ['!!> (<< 404684003)', 'expand'], ['!!< (<< 404684003)', 'expand'], ['<< (<< 404684003)', 'expand'],
  ['>> (<< 404684003)', 'expand'], ['< (< 138875005)', 'expand'], ['^ (<< 138875005)', 'expand'], ['^ *', 'expand'],
  // membership checks of sets that have to be worked out whole
  ['>> (<< 404684003)', 'validate'], ['< (< 138875005)', 'validate'], ['^ (<< 138875005)', 'validate'],
  ['* : [1..3] 363698007 = << 123037004', 'validate'], ['(<< 404684003) {{ + HISTORY-MAX }}', 'validate'],
  // refinements
  ['* : << 138875005 = *', 'expand'], ['* : 363698007 != << 123037004', 'expand'], ['* : * = << 123037004', 'expand'],
  ['<< 404684003 : 363698007 != << 39057004', 'expand'], ['* : R * = << 404684003', 'expand'], ['* . 363698007 . 116680003', 'expand'],
  // description filters with many terms (they may run out of ECL time: that is an answer, in pieces)
  ['<< 404684003 {{ term = (' + list(1000, (i) => '"z' + String.fromCharCode(97 + (i % 26)) + '"') + ') }}', 'expand'],
  ['<< 404684003 {{ term = (' + list(300, (i) => '"z' + String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + (i >> 5)) + '"') + ') }}', 'expand'],
  ['<< 404684003 {{ term = (' + list(300, (i) => 'wild:"*z' + String.fromCharCode(97 + (i % 26)) + '*"') + ') }}', 'expand'],
  ['<< 404684003 {{ term != (' + list(100, (i) => '"zq' + i + '"') + ') }}', 'expand'],
  // member filters on the ICD-10 map
  ['^ 447562003 {{ M mapTarget != (' + list(1000, (i) => '"A' + String(i).padStart(2, '0') + '"') + ') }}', 'expand'],
  ['^ 447562003 {{ M mapTarget = (' + list(1000, (i) => '"é' + i + '"') + ') }}', 'expand'],
  ['^ 447562003 {{ M mapAdvice = (' + list(1000, (i) => '"é' + i + '"') + ') }}', 'expand'],
  // main's evaluator
  ['(' + Array.from({ length: 60 }, () => '<< 138875005').join(' AND ') + ') AND ' + MAIN, 'expand'],
  ['(' + Array.from({ length: 60 }, () => '<< 138875005').join(' MINUS (') + ')'.repeat(59) + ') OR ' + MAIN, 'expand'],
  ['(^ 447562003) AND ' + MAIN, 'expand'], ['(^ 447562003 {{ M mapTarget = "I21.9" }}) OR ' + MAIN, 'expand'],
  ['(<< (<< 404684003)) AND ' + MAIN, 'expand'], ['(<< 404684003 {{ term = "heart" }}) AND ' + MAIN, 'expand'],
  ['(>> (<< 64572001)) AND ' + MAIN, 'expand'],
  // a hierarchy operator on a big set inside the part main's evaluator answers (it was a walk from each member)
  ['< 404684003 : { [1..1] 363698007 = >> (<< 64572001) }', 'expand'], ['< 404684003 : { [1..1] 363698007 = !!> (<< 123037004) }', 'expand'],
];

// what still stalls (2026-12-27, International edition 20260701, a developer's machine)
const KNOWN = [
  // 500 free sets ORed or ANDed are combined, and the result ordered, with no pause: 110-230 ms
  [Array.from({ length: 500 }, () => '<< 138875005').join(' OR '), 'expand'],
  [Array.from({ length: 500 }, () => '<< 138875005').join(' AND '), 'expand'],
  // main's evaluator: ^ of an expression with a member filter reads each reference set's members in
  // one piece (only a reference set the expression names is read first, in ranges): 220-520 ms
  ['^ (<< 447562003) {{ M mapTarget = "I21.9" }}', 'expand'],
];

(DB ? describe : describe.skip)('SNOMED CT ECL on a full edition: the longest stall of each expression', () => {
  let factory, i18n;

  beforeAll(async () => {
    i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
    factory = await loadSqliteV2Factory(i18n, DB);
  }, 180000);

  afterAll(() => {
    if (factory) factory.store.close();
  });

  /** run one expression as a request would; the longest time the event loop went without a turn (ms) */
  async function stall(text, mode) {
    const op = new OperationContext('en', i18n, 'ecl-stall-probe', 30);
    let last = performance.now();
    let longest = 0;
    let running = true;
    const tick = () => {
      const now = performance.now();
      longest = Math.max(longest, now - last);
      last = now;
      if (running) setImmediate(tick);
    };
    await new Promise((resolve) => setImmediate(resolve));
    last = performance.now();
    setImmediate(tick);
    try {
      const p = await factory.build(op, []);
      const prep = await p.getPrepContext(mode === 'expand', null);
      await p.doesFilter('constraint', '=', text);
      await p.filter(prep, mode === 'expand', 'constraint', '=', text);
      const sets = await p.executeFilters(prep);
      if (mode === 'expand') await p.filterSize(prep, sets[0]);
      else await p.filterLocate(prep, sets[0], FINDING);
    } catch (e) {
      // out of ECL time is an answer (422 too-costly); anything else is a failure
      if (!(e && e.cause === 'too-costly')) throw e;
    } finally {
      await new Promise((resolve) => setImmediate(resolve));
      running = false;
    }
    return Math.round(longest);
  }

  const name = (text, mode) => `${mode}: ${text.length > 100 ? text.slice(0, 97) + '... (' + text.length + ')' : text}`;

  test.each(CASES.map(([text, mode]) => [name(text, mode), text, mode]))('%s', async (_n, text, mode) => {
    expect(await stall(text, mode)).toBeLessThanOrEqual(MAX);
  }, 60000);

  (process.env.ECL_STALL_KNOWN ? describe : describe.skip)('known to stall (ECL_STALL_KNOWN=1)', () => {
    test.each(KNOWN.map(([text, mode]) => [name(text, mode), text, mode]))('%s', async (_n, text, mode) => {
      expect(await stall(text, mode)).toBeLessThanOrEqual(MAX);
    }, 60000);
  });
});
