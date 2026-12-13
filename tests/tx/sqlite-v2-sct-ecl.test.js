'use strict';

// SNOMED CT ECL with description filters ({{ term = ... }}, dialect, language, type, active; 1.0.4
// #401 narrows the term filters by the text index) and compound ECL: the same concepts as
// cs-snomed.js, in its order (_eclIntersect: the right side's; _eclUnion: the left's, then the
// right's; _eclMinus: the left's; refinements and {{ }} filters: their base's; << X: X first; <<! X:
// X, then its children in release order), on the test edition's cache and its reverse-loaded file.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { SnomedServicesFactory } = require('../../tx/cs/cs-snomed');
const { SnomedImporter } = require('../../tx/importers/import-sct.module');
// main's importer requires the license the edition is distributed under (cache format 21)
const SCT_LICENSE = path.join(__dirname, '../../tx/data/snomed/license.txt');
const { importSnomedV2FromCache } = require('../../tx/importers/import-sct-v2-cache.module');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
const { Engine } = require('../../tx/sqlite-v2/engine/engine');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { mergeSnapshot } = require('../helpers/sqlite-v2-test-helpers');

const SRC = path.resolve(__dirname, '../../tx/data/snomed');
let dir, op, main, engine;

async function mainCache(snap, dest, language) {
  const quiet = jest.spyOn(console, 'log').mockImplementation(() => {});
  try {
    await new SnomedImporter({ source: snap, dest, edition: '31000003106', version: '20250909',
      uri: 'http://snomed.info/sct/31000003106/version/20250909', language, license: SCT_LICENSE, verbose: false, overwrite: true }).run();
  } finally { quiet.mockRestore(); }
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-sct-ecl-'));
  const langDefs = await TestUtilities.loadLanguageDefinitions();
  op = new OperationContext('en', await TestUtilities.loadTranslations(langDefs));
  const snap = path.join(dir, 'Snapshot');
  mergeSnapshot(SRC, snap);
  await mainCache(snap, path.join(dir, 't.cache'), 'en-US');
  main = new SnomedServicesFactory(op.i18n, path.join(dir, 't.cache'));
  await main.load();
  await importSnomedV2FromCache({ source: path.join(dir, 't.cache'), dest: path.join(dir, 't.db'), overwrite: true, normalForms: false, log: () => {} });
  engine = await loadSqliteV2Factory(op.i18n, path.join(dir, 't.db'));
}, 180000);

afterAll(async () => {
  if (engine) engine.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

/** the codes an ECL filter selects, in the provider's order (as expand.js walks the filter set) */
async function ecl(factory, text) {
  const p = await factory.build(op, []);
  const prep = await p.getPrepContext(true, null);
  await p.filter(prep, true, 'constraint', '=', text);
  const sets = await p.executeFilters(prep);
  const out = [];
  while (await p.filterMore(prep, sets[0])) out.push(await p.code(await p.filterConcept(prep, sets[0])));
  return out;
}

async function same(text) {
  const want = await ecl(main, text);
  expect([text, await ecl(engine, text)]).toEqual([text, want]);
  return want;
}

describe('SNOMED CT ECL description filters and compound ECL, as cs-snomed.js', () => {
  test('description filters: term, dialect, language, type, active', async () => {
    for (const e of ['<< 159033005 {{ term = "dietitian" }}', '<< 159033005 {{ term = "renal diet" }}', '<< 159033005 {{ term = "DIET" }}',
      '<< 159033005 {{ term = ("renal" "liver") }}', '<< 159033005 {{ term = wild:"*dietitian" }}', '<< 159033005 {{ term != "renal" }}',
      '<< 159033005 {{ term = "a" }}', '<< 159033005 {{ term = "dietitian", dialect = en-us }}', '<< 159033005 {{ dialect = en-us (prefer) }}',
      '<< 159033005 {{ dialect = en-gb }}', '<< 159033005 {{ term = "dietitian", language = en }}', '<< 159033005 {{ term = "dietitian", type = fsn }}',
      '<< 159033005 {{ term = "dietitian", active = true }}', '<< 159033005 {{ term = "dietitian", active = false }}',
      '<< 159033005 {{ D term = "dietitian" }} {{ D term = "renal" }}', '<< 138875005 {{ term = "dietitian" }}']) await same(e);
    expect((await same('<< 159033005 {{ term = "dietitian", dialect = en-us }}')).length).toBeGreaterThan(1);
    expect((await same('<< 159033005 {{ term = "dietitian" }}'))[0]).toBe('159033005');
  });

  test('compound ECL in cs-snomed.js\'s order', async () => {
    for (const e of ['<< 309413008 OR << 159033005', '<< 159033005 OR << 309413008', '<< 159033005 AND << 309413008', '<< 309413008 AND << 159033005',
      '<< 159033005 AND *', '* AND << 159033005', '<< 159033005 MINUS << 309413008', '<<! 159033005', '<< 159033005', '< 159033005',
      '(<< 159033005 {{ term = "renal" }}) OR (<< 159033005 {{ term = "liver" }})', '<< 159033005 MINUS (<< 159033005 {{ term = "renal" }})']) await same(e);
    expect((await same('<< 309413008 OR << 159033005'))[0]).toBe('309413008');
  });

  test('{{ + HISTORY-* }} preserves focus-first ordering before added inactive concepts, as cs-snomed.js', async () => {
    for (const e of [
      '<< 404684003 {{ + HISTORY-MIN }}',
      '<< 404684003 {{ + HISTORY-MOD }}',
      '<< 404684003 {{ + HISTORY-MAX }}',
    ]) {
      const got = await same(e);
      expect(got[0]).toBe('404684003');
    }
  });

  test('?fhir_vs=refset lists the same reference sets as cs-snomed.js (including language refsets)', async () => {
    // In this minimal test edition, 900000000000534007 (Module dependency refset) has no concept row,
    // so main's cache stores definition=0 (concept index 0 = 192008); every real refset matches.
    const want = (await main.buildKnownValueSet('http://snomed.info/sct?fhir_vs=refset', null)).compose.include[0].concept
      .map((c) => c.code).filter((c) => c !== '192008').sort();
    const got = (await engine.buildKnownValueSet('http://snomed.info/sct?fhir_vs=refset', null)).compose.include[0].concept
      .map((c) => c.code).sort();
    expect(got).toEqual(want);
    expect(got).toContain('900000000000509007');
    expect(got).toContain('900000000000508004');
  });
});

// tx.fhir.org, 2026-12: {{ + HISTORY }} on the US and UK editions held the event loop for
// 2.4-6.3 s: each evaluation read the whole of each association refset. The index is built once
// per file, in ranges with a pause between (store.historyIndexG), and kept
describe('SNOMED CT ECL {{ + HISTORY }}, as cs-snomed.js', () => {
  const HISTORY = ['<< 74400008 {{ + HISTORY }}', '<< 74400008 {{ + HISTORY-MAX }}', '<< 74400008 {{ + HISTORY-MOD }}',
    '<< 74400008 {{ + HISTORY-MIN }}', '<< 49755003 {{ + HISTORY }}', '<< 4896000 {{ + HISTORY }}', '<< 138875005 {{ + HISTORY-MOD }}',
    '<< 74400008 {{ + HISTORY (<< 900000000000522004) }}'];

  test('the same concepts as cs-snomed.js', async () => {
    for (const e of HISTORY) await same(e);
    expect(await ecl(engine, '<< 74400008 {{ + HISTORY }}')).toContain('307530000');
  });

  test('each association refset is read once for the file, in ranges with a pause between; later evaluations use the index', async () => {
    const S = engine.store;
    S._historyIndexes = null;
    const reads = jest.spyOn(S, 'refsetMemberRows');
    const pauses = jest.spyOn(op, 'checkAndYield');
    try {
      const first = await ecl(engine, '<< 74400008 {{ + HISTORY }}');
      const read = reads.mock.calls.length;
      expect(read).toBeGreaterThan(0);
      // every read in a range of concepts
      for (const call of reads.mock.calls) expect(call[2] && call[2].concepts).toBeTruthy();
      expect(pauses).toHaveBeenCalled();
      expect(await ecl(engine, '<< 74400008 {{ + HISTORY }}')).toEqual(first);
      await ecl(engine, '<< 49755003 {{ + HISTORY }}');
      expect(reads.mock.calls.length).toBe(read);
      // what is kept: a frozen bitmap of the targets, and typed arrays
      const [index] = S._historyIndexes.values();
      expect(index.targets.isFrozen).toBe(true);
      expect(index.sources).toBeInstanceOf(Uint32Array);
      expect(index.starts[index.keys.length]).toBe(index.sources.length);
    } finally {
      reads.mockRestore();
      pauses.mockRestore();
    }
  });
});

describe('SNOMED CT ECL reversed is-a (triage B6), as cs-snomed.js', () => {
  test('R 116680003 |Is a| = X is X\'s parents; 116680003 = X its children', async () => {
    for (const x of ['126081001', '763158003', '105590001']) {
      const parents = await same('* : R 116680003 = ' + x);
      expect(new Set(parents)).toEqual(new Set(await ecl(main, '>! ' + x)));
      expect(parents.length).toBeGreaterThan(0);
      await same('* : 116680003 = ' + x);
    }
    // a wildcard attribute, and an attribute set, include is-a, both ways
    await same('* : R * = 126081001');
    await same('* : * = 105590001');
    await same('* : R << 246061005 = 126081001');
    await same('* : << 246061005 = 105590001');
    await same('* : R 127489000 = 776168003');
  });
});

describe('SNOMED CT ECL the engine hands to main\'s ECL (sct-main-ecl.js)', () => {
  test('evaluated by main\'s (async) ECL first, then compiled: the same codes as cs-snomed.js', async () => {
    const texts = ['< 404684003 : { [1..1] 363698007 = << 123037004 }', '< 404684003 : { [0..1] 363698007 = * }'];
    for (const text of texts) {
      const want = await same(text);
      expect([text, want.length > 0]).toEqual([text, true]);
      // the engine did not evaluate it: main's result is kept for the file
      expect(engine.store._mainEcl && engine.store._mainEcl.has(text)).toBe(true);
    }
  });

  test('member filters {{ M ... }} inside fallback ECL match cs-snomed.js (getMemberKindsAndValues / getMember)', async () => {
    // Role-group OR / cardinality / != triggers eclFallback to sct-main-ecl.js; inside it,
    // cs-snomed.js indexes = filters on integer/string member fields via getMemberKindsAndValues + getMember.
    const positiveCases = [
      '(< 404684003 : { [1..2] 363698007 = << 123037004 OR 116676008 = * }) OR (^ 1000901000003102 {{ M mapGroup = #1, mapPriority = #1 }})',
      '(< 404684003 : { [1..2] 363698007 != << 123037004 OR 363698007 != (^ 1000901000003102 {{ M mapGroup = #1, mapPriority = #1 }}) })',
      '(< 404684003 : { [1..2] 363698007 = << 123037004 OR 116676008 = * }) OR (^ 1000901000003102 {{ M mapTarget = "S36.115" }})',
      '(^ 1000901000003102 {{ M mapGroup = #2, mapTarget = "Y92.9" }}) : { [0..1] 363698007 = * }'
    ];
    for (const text of positiveCases) {
      const want = await same(text);
      expect([text, want.length > 0]).toEqual([text, true]);
      expect(engine.store._mainEcl && engine.store._mainEcl.has(text)).toBe(true);
    }
    expect(await same('(^ 1000901000003102 {{ M mapGroup = #2, mapTarget = "Y92.9" }}) : { [0..1] 363698007 = * }')).toEqual(['262797004']);

    // Empty-result case matching Seed 7 shape
    const emptyCase = '(^ 1000901000003102 {{ M mapGroup = #1, mapPriority = #1 }}) : { [1..2] 363698007 != * OR 116676008 != (^ 1000901000003102 {{ M mapGroup = #1, mapPriority = #1 }}) }, { 363698007 = 1000901000003102 }';
    expect(await same(emptyCase)).toEqual([]);
    expect(engine.store._mainEcl && engine.store._mainEcl.has(emptyCase)).toBe(true);
  });

  test('a request stopped while main\'s ECL evaluates (out of time, the client gone): 422 too-costly as cs-snomed.js, and not kept for the next request', async () => {
    const text = '< 404684003 : { [1..1] 116676008 = * }';
    const stopped = async (factory, how) => {
      const ctx = new OperationContext('en', op.i18n);
      if (how === 'client gone') ctx.markClientGone();
      else { ctx.timeLimit = -1; OperationContext._checkCounter = 1000; } // the next time check fails
      const p = await factory.build(ctx, []);
      const prep = await p.getPrepContext(true, null);
      try {
        await p.filter(prep, true, 'constraint', '=', text);
        return 'no error';
      } catch (e) {
        return { cause: e.cause, status: e.statusCode, msgId: e.msgId || null, abandoned: !!e.abandoned };
      }
    };
    for (const how of ['out of time', 'client gone']) {
      const want = await stopped(main, how);
      expect(want).toEqual(expect.objectContaining({ cause: 'too-costly', status: 422 }));
      expect([how, await stopped(engine, how)]).toEqual([how, want]);
      expect(engine.store._mainEcl && engine.store._mainEcl.has(text)).toBeFalsy();
    }
    // the next request evaluates it: the codes cs-snomed.js gives
    expect((await same(text)).length).toBeGreaterThan(0);
    expect(engine.store._mainEcl.has(text)).toBe(true);
  });

  test('withMainEcl: one pass per distinct expression, kept for the request; no progress is Unsupported', async () => {
    const M = require('../../tx/sqlite-v2/sct-main-ecl');
    const pins = new Map();
    const texts = Array.from({ length: 40 }, (_, k) => `< 404684003 : { [0..${k + 1}] 363698007 = * }`);
    let passes = 0;
    if (engine.store._mainEcl) engine.store._mainEcl.clear(); // (earlier tests evaluated some)
    // a compile that needs each in turn (as a compose of 40 includes does)
    const got = await M.withMainEcl(() => {
      passes++;
      for (const t of texts) if (M.mainEclResult(engine.store, t, pins) === undefined) throw new M.NeedsMainEcl(engine.store, t);
      return 'compiled';
    }, op, pins);
    expect([got, passes, pins.size]).toEqual(['compiled', 41, 40]);
    // the request's results are its own: dropping the file's doesn't undo them
    engine.store._mainEcl.clear();
    expect(texts.every((t) => M.mainEclResult(engine.store, t, pins) !== undefined)).toBe(true);
    // a compile that asks for one it was given (no progress) gives up as Unsupported, not NeedsMainEcl
    await expect(M.withMainEcl(() => { throw new M.NeedsMainEcl(engine.store, texts[0]); }, op, pins)).rejects.toMatchObject({ unsupported: true });
  });

  test('an unknown concept in such ECL is reported as before (a filter error, at compile)', async () => {
    const p = await engine.build(op, []);
    const prep = await p.getPrepContext(true, null);
    await expect(p.filter(prep, true, 'constraint', '=', '< 404684003 : { [1..1] 363698007 = << 999999999999 }')).rejects.toThrow();
  });
});

describe('{{ + HISTORY-* }} ignores description-level association refsets (item subjects)', () => {
  test('HISTORY-MAX skips 900000000000531004 |REFERS TO| and item rows in mixed association refsets', () => {
    const dbPath = path.join(dir, 'history-item-refset.db');
    const b = new TerminologyBuilder(dbPath, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://snomed.info/sct', version: 'http://snomed.info/sct/900000000000207008/version/20260701' });
    b.reading({
      meta: { grammar: 'snomed' },
      filters: [{ code: 'constraint', operators: ['='], reads: 'grammar' }]
    });
    const isa = b.property({ code: '116680003', shape: 'link', subsumption: true, refinable: true });
    const c = {
      histRoot: b.concept('900000000000522004', { active: true, display: 'Historical association' }),
      sameAs: b.concept('900000000000527005', { active: true, display: 'SAME AS association reference set' }),
      wasA: b.concept('900000000000528000', { active: true, display: 'WAS A association reference set' }),
      refersTo: b.concept('900000000000531004', { active: true, display: 'REFERS TO concept association reference set' }),
      mod: b.concept('900000000000207008', { active: true, display: 'SNOMED CT core module' }),
      asthma: b.concept('195967001', { active: true, display: 'Asthma' }),
      asthmaticEos: b.concept('233691007', { active: true, display: 'Asthmatic pulmonary eosinophilia' }),
      pulmEos: b.concept('367542003', { active: true, display: 'Pulmonary eosinophilia' }),
      oldAsthma: b.concept('100001', { active: false, display: 'Old asthma' }),
      oldEos: b.concept('100002', { active: false, display: 'Old asthmatic pulmonary eosinophilia' })
    };
    b.link(c.sameAs, isa, c.histRoot);
    b.link(c.wasA, isa, c.histRoot);
    b.link(c.refersTo, isa, c.histRoot);
    b.link(c.asthmaticEos, isa, c.asthma);
    const fields = [{ name: 'effectiveTime', type: 't' }, { name: 'moduleId', type: 'c' }, { name: 'targetComponentId', type: 'c', target: true }];
    const pSameAs = b.property({ code: '900000000000527005', concept: c.sameAs, shape: 'record', fields });
    const pWasA = b.property({ code: '900000000000528000', concept: c.wasA, shape: 'record', fields });
    const pRefersTo = b.property({ code: '900000000000531004', concept: c.refersTo, shape: 'record', fields });
    const inactiveDesc1 = b.item(c.pulmEos, { language: 'en', text: 'Eosinophilic asthma', active: false });
    const inactiveDesc2 = b.item(c.pulmEos, { language: 'en', text: 'Asthma-like eosinophilia', active: false });
    b.record(pSameAs, c.oldAsthma, { target: c.asthma, fields: ['20220228', c.mod] });
    b.record(pWasA, c.oldEos, { target: c.asthmaticEos, fields: ['20220228', c.mod] });
    b.record(pWasA, inactiveDesc2, { target: c.asthma, fields: ['20220228', c.mod] });
    b.record(pRefersTo, inactiveDesc1, { target: c.asthmaticEos, fields: ['20220228', c.mod] });
    b.finish();

    const s = openStore(dbPath);
    try {
      const eng = new Engine(s);
      const evalEcl = (text) => {
        const comp = new Compiler({ store: s, grammar: {} });
        const bm = eng.evaluate(comp.ecl(text));
        const rows = s.conceptRows(bm.toArray());
        return bm.toArray().map((id) => rows.get(id).code).sort();
      };
      expect(evalEcl('<< 195967001 {{ + HISTORY-MAX }}')).toEqual(['100001', '100002', '195967001', '233691007']);
      expect(evalEcl('<< 195967001 {{ + HISTORY (900000000000531004) }}')).toEqual(['195967001', '233691007']);
      expect(evalEcl('<< 195967001 {{ + HISTORY (900000000000528000) }}')).toEqual(['100002', '195967001', '233691007']);
      expect(s.refsetMemberRows(s.idOf('900000000000531004'), null, { conceptsOnly: true })).toEqual([]);
      expect(() => evalEcl('(<< 195967001).1166760')).toThrow('The SNOMED CT Concept 1166760 is not known');
    } finally {
      s.close();
    }
  });
});
