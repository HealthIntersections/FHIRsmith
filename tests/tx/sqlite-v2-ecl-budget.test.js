// The time one request may spend on SNOMED CT ECL (tx/sqlite-v2/ecl-budget.js, modules.tx.eclTimeLimit):
// compiling (which doesn't pause: it checks for itself), evaluating (at its pauses and planned
// reads), and main's evaluator (sct-main-ecl.js) all count; over the limit is a 422 too-costly.

const fs = require('fs');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { settings } = require('../../tx/sqlite-v2/settings');
const { EclBudget } = require('../../tx/sqlite-v2/ecl-budget');
const { OperationContext } = require('../../tx/operation-context');
const TXModule = require('../../tx/tx');
const { TestUtilities } = require('../test-utilities');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

let dir, i18n, engine;
const saved = settings.eclTimeLimitMs;

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-ecl-budget-');
  const langDefs = await TestUtilities.loadLanguageDefinitions();
  i18n = await TestUtilities.loadTranslations(langDefs);
  engine = await loadSqliteV2Factory(new OperationContext('en', i18n).i18n, await importSnomedTestEdition(dir));
}, 180000);

afterAll(() => {
  if (engine) engine.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

afterEach(() => {
  settings.eclTimeLimitMs = saved;
});

/** a request (its own OperationContext, so its own budget) evaluating an ECL filter */
async function ecl(text, op = new OperationContext('en', i18n)) {
  const p = await engine.build(op, []);
  const prep = await p.getPrepContext(true, null);
  await p.filter(prep, true, 'constraint', '=', text);
  const sets = await p.executeFilters(prep);
  const out = [];
  while (await p.filterMore(prep, sets[0])) out.push(await p.code(await p.filterConcept(prep, sets[0])));
  return out;
}

/** an OperationContext whose compute clock is ms ahead, each time it is read, of the last */
function fastClock(step) {
  const op = new OperationContext('en', i18n);
  let t = 0;
  op.computeElapsed = () => (t += step);
  return op;
}

describe('EclBudget', () => {
  const clock = () => {
    let t = 0;
    return { tick: (ms) => { t += ms; }, op: { computeElapsed: () => t } };
  };

  test('counts the time ECL sections are open, nested ones once', () => {
    const { tick, op } = clock();
    const b = new EclBudget(op, 1000);
    tick(500); // not ECL
    b.begin('<< 1');
    tick(100);
    b.begin();
    tick(50);
    b.end();
    expect(b.active).toBe(true);
    tick(50);
    b.end();
    expect(b.active).toBe(false);
    tick(5000); // not ECL
    expect(b.elapsed()).toBe(200);
    b.begin();
    tick(300);
    expect(b.elapsed()).toBe(500);
    b.end();
  });

  test('over the limit: a 422 too-costly, ECL_TOO_COSTLY_TIME, naming the expression', () => {
    const { tick, op } = clock();
    op.i18n = { translate: (id, langs, params) => `${id}: ${params.join(' | ')}` };
    const b = new EclBudget(op, 1500);
    b.begin('<< 404684003 AND ^ 1000901000003102 {{ M mapTarget = "I10" }}');
    tick(1500);
    b.check('here');
    tick(1);
    let e;
    try {
      b.check('here');
    } catch (err) {
      e = err;
    }
    expect(e.cause).toBe('too-costly');
    expect(e.statusCode).toBe(422);
    expect(e.msgId).toBe('ECL_TOO_COSTLY_TIME');
    expect(e.message).toBe('ECL_TOO_COSTLY_TIME: 1.5 | << 404684003 AND ^ 1000901000003102 {{ M mapTarget = "I10" }}');
    expect(e.place).toBe('here');
  });

  test('#546: the message names the expression running when the budget runs out, not the request\'s first', () => {
    const { tick, op } = clock();
    op.i18n = { translate: (id, langs, params) => `${id}: ${params.join(' | ')}` };
    const b = new EclBudget(op, 1000);
    b.begin('<< 1 (quick)');
    tick(5);
    b.end();
    b.begin('<< 2 (slow)');
    // (a nested section, an expression inside it, doesn't change it)
    b.begin('<< 3 (inside)');
    tick(2000);
    expect(() => b.check()).toThrow('ECL_TOO_COSTLY_TIME: 1 | << 2 (slow)');
    b.end();
    b.end();
    // (an outer section with no expression: the first nested one's)
    b.begin();
    b.begin('<< 4 (nested)');
    expect(() => b.check()).toThrow('ECL_TOO_COSTLY_TIME: 1 | << 4 (nested)');
  });

  test('no limit: 0 or Infinity', () => {
    const { tick, op } = clock();
    for (const limit of [0, Infinity]) {
      const b = new EclBudget(op, limit);
      b.begin();
      tick(1e9);
      expect(() => b.check()).not.toThrow();
    }
  });

  test('one for each request (OperationContext), with the limit set', () => {
    settings.eclTimeLimitMs = 1234;
    const a = new OperationContext('en', i18n);
    expect(EclBudget.of(a)).toBe(EclBudget.of(a));
    expect(EclBudget.of(a).limitMs).toBe(1234);
    expect(EclBudget.of(new OperationContext('en', i18n))).not.toBe(EclBudget.of(a));
    expect(EclBudget.of(null)).toBeNull();
  });

  test('eclTimeLimit: seconds; 10 by default; 0 = no limit; nonsense = the default', () => {
    expect(TXModule.eclTimeLimitMs({})).toBe(10000);
    expect(TXModule.eclTimeLimitMs({ eclTimeLimit: 2.5 })).toBe(2500);
    expect(TXModule.eclTimeLimitMs({ eclTimeLimit: 0 })).toBe(Infinity);
    expect(TXModule.eclTimeLimitMs({ eclTimeLimit: -1 })).toBe(10000);
    expect(TXModule.eclTimeLimitMs({ eclTimeLimit: 'long' })).toBe(10000);
  });
});

describe('the ECL time limit, in requests', () => {
  const expectTooCostly = async (promise) => {
    const e = await promise.then(() => null, (err) => err);
    expect(e).not.toBeNull();
    expect([e.msgId, e.statusCode, e.cause]).toEqual(['ECL_TOO_COSTLY_TIME', 422, 'too-costly']);
    return e;
  };

  test('within it: the answer', async () => {
    expect(await ecl('<< 404684003 AND ^ 1000901000003102 {{ M mapTarget = "Y92.9" }}')).toEqual(['262797004']);
  });

  test('compiling stops when over it (a clock 1 s ahead at each reading, a limit of 10 s)', async () => {
    settings.eclTimeLimitMs = 10000;
    const terms = Array.from({ length: 30 }, (_, i) => `(262797004 AND ^ 1000901000003102 {{ M mapTarget = "X${i}" }})`).join(' OR ');
    const e = await expectTooCostly(ecl(terms, fastClock(1000)));
    expect(e.place).toMatch(/compiling ECL|member/);
    expect(e.message).toContain('262797004 AND ^ 1000901000003102');
  });

  test('evaluating stops when over it', async () => {
    settings.eclTimeLimitMs = 10000;
    // compiling reads the clock a few times; then the evaluation's reads (spend) and pauses go over
    const op = new OperationContext('en', i18n);
    let t = 0;
    let compiled = false;
    op.computeElapsed = () => (compiled ? (t += 20000) : t);
    const p = await engine.build(op, []);
    const prep = await p.getPrepContext(true, null);
    await p.filter(prep, true, 'constraint', '=', '<< 138875005');
    compiled = true;
    await expectTooCostly(p.executeFilters(prep).then(async (sets) => {
      while (await p.filterMore(prep, sets[0])) await p.filterConcept(prep, sets[0]);
    }));
  });

  test('main\'s evaluator (an expression this engine hands on) counts too', async () => {
    settings.eclTimeLimitMs = 10000;
    // a cardinality with != : main's ECL evaluates it (sct-main-ecl.js)
    const text = '< 404684003 : [1..2] { 363698007 != << 123037004 }';
    const op = fastClock(3000);
    const e = await expectTooCostly(ecl(text, op));
    // stopped in main's evaluator (its deadCheck places are ecl:...), not while compiling
    expect(e.place).toMatch(/^ecl:|^main ECL$/);
  });

  test('ECL time is the request\'s, across its expressions; another request starts again', async () => {
    const op = new OperationContext('en', i18n);
    let t = 0;
    op.computeElapsed = () => t;
    // each ECL section that opens takes 1 s (the clock moves when one opens)
    const budget = EclBudget.of(op);
    budget.limitMs = Infinity;
    const begin = budget.begin.bind(budget);
    budget.begin = (text) => {
      begin(text);
      t += 1000;
    };
    expect(await ecl('<< 404684003', op)).not.toEqual([]);
    const one = budget.elapsed();
    expect(one).toBeGreaterThan(0);
    // room for two expressions, not three
    budget.limitMs = one * 2.5;
    expect(await ecl('<< 404684003', op)).not.toEqual([]);
    await expectTooCostly(ecl('<< 404684003', op));
    expect(await ecl('<< 404684003')).not.toEqual([]);
  });

  test('no limit (0): nothing stops it', async () => {
    settings.eclTimeLimitMs = 0;
    expect(await ecl('<< 404684003 AND ^ 1000901000003102 {{ M mapTarget = "Y92.9" }}', fastClock(1e9))).toEqual(['262797004']);
  });
});

describe('the {{ + HISTORY }} index: one build for the process, which requests wait for, uncharged', () => {
  const HISTORY = '<< 74400008 {{ + HISTORY }}';

  test('requests at the same time share one build of each index', async () => {
    const S = engine.store;
    S._historyIndexes = null;
    const builds = jest.spyOn(S, '_historyIndexBuildG');
    try {
      const [a, b, c] = await Promise.all([ecl(HISTORY), ecl(HISTORY), ecl('<< 49755003 {{ + HISTORY }}')]);
      expect(a).toContain('307530000');
      expect(b).toEqual(a);
      expect(c.length).toBeGreaterThan(0);
      const built = builds.mock.calls.map(call => call[0]);
      expect(built.length).toBeGreaterThan(0);
      expect(new Set(built).size).toBe(built.length);
      // and kept: no more builds
      builds.mockClear();
      await ecl(HISTORY);
      expect(builds).not.toHaveBeenCalled();
    } finally {
      builds.mockRestore();
    }
  });

  test('the wait isn\'t charged to the request\'s ECL budget (a build longer than the budget)', async () => {
    const S = engine.store;
    S._historyIndexes = null;
    settings.eclTimeLimitMs = 300;
    const real = S._historyIndexBuildG.bind(S);
    // a build that takes about a second of compute, in pieces
    const slow = jest.spyOn(S, '_historyIndexBuildG').mockImplementation(function* (rid) {
      for (let i = 0; i < 100; i++) {
        const until = performance.now() + 10;
        while (performance.now() < until) { /* the build's work */ }
        yield;
      }
      return yield* real(rid);
    });
    try {
      const op = new OperationContext('en', i18n);
      const t = performance.now();
      expect(await ecl(HISTORY, op)).toContain('307530000');
      expect(performance.now() - t).toBeGreaterThan(900);
      // the second of building is in neither the request's ECL time nor its compute time
      expect(op.eclBudget.elapsed()).toBeLessThan(300);
      expect(op.computeElapsed()).toBeLessThan(500);
    } finally {
      slow.mockRestore();
    }
  });

  test('evaluated synchronously, the index is built there and then', async () => {
    const S = engine.store;
    const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
    const { Evaluator } = require('../../tx/sqlite-v2/engine/evaluate');
    const want = await ecl(HISTORY);
    S._historyIndexes = null;
    const node = new Compiler({ store: S, grammar: engine.grammarRules }).ecl(HISTORY);
    const got = new Evaluator(S).mat(node).toArray().map(id => S.codesOfNodes([id]).get(id));
    expect(got.sort()).toEqual([...want].sort());
    expect(S._historyIndexes.size).toBeGreaterThan(0);
  });
});
