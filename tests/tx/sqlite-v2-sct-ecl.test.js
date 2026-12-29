'use strict';

// SNOMED CT ECL on sqlite-v2 over the test edition (the RF2 in tx/data/snomed): description filters
// ({{ term = ... }}, dialect, language, type, active), compound ECL, {{ + HISTORY }}, reversed is-a,
// and the ECL the engine hands to main's ECL evaluator (sct-main-ecl.js).

const fs = require('fs');
const path = require('path');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore, storesOpen } = require('../../tx/sqlite-v2/store');
const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
const { Engine } = require('../../tx/sqlite-v2/engine/engine');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

let dir, op, engine;

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-sct-ecl-');
  const langDefs = await TestUtilities.loadLanguageDefinitions();
  op = new OperationContext('en', await TestUtilities.loadTranslations(langDefs));
  engine = await loadSqliteV2Factory(op.i18n, await importSnomedTestEdition(dir));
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

const v2 = (text) => ecl(engine, text);

describe('SNOMED CT ECL description filters and compound ECL', () => {
  test('description filters: term, dialect', async () => {
    expect((await v2('<< 159033005 {{ term = "dietitian", dialect = en-us }}')).length).toBeGreaterThan(1);
    expect((await v2('<< 159033005 {{ term = "dietitian" }}'))[0]).toBe('159033005');
  });

  test('compound ECL: a union lists its left side first', async () => {
    expect((await v2('<< 309413008 OR << 159033005'))[0]).toBe('309413008');
  });

  // tx.fhir.org, 2026-12: the history index read SAME AS 50,000 concepts at a time; its inactive
  // concepts cluster, so one piece was 517 ms on the International edition
  test('the history index is built a piece at a time (settings.memberRangeChunk concepts), the same index', () => {
    const { settings } = require('../../tx/sqlite-v2/settings');
    const S = engine.store;
    const saved = settings.memberRangeChunk;
    const build = (chunk) => {
      settings.memberRangeChunk = chunk;
      // REPLACED BY (the test edition has no SAME AS)
      const g = S._historyIndexBuildG(S.idOf('900000000000526001'));
      let pieces = 0;
      let r = g.next();
      while (!r.done) { pieces++; r = g.next(); }
      return { pieces, index: r.value };
    };
    try {
      const whole = build(1000000);
      const small = build(100);
      expect(small.pieces).toBeGreaterThan(whole.pieces + 10);
      expect(Array.from(small.index.keys)).toEqual(Array.from(whole.index.keys));
      expect(Array.from(small.index.starts)).toEqual(Array.from(whole.index.starts));
      expect(Array.from(small.index.sources)).toEqual(Array.from(whole.index.sources));
      expect(whole.index.keys.length).toBeGreaterThan(0);
    } finally {
      settings.memberRangeChunk = saved;
    }
  });

  test('{{ + HISTORY-* }} preserves focus-first ordering before added inactive concepts', async () => {
    for (const e of [
      '<< 404684003 {{ + HISTORY-MIN }}',
      '<< 404684003 {{ + HISTORY-MOD }}',
      '<< 404684003 {{ + HISTORY-MAX }}',
    ]) {
      const got = await v2(e);
      expect(got[0]).toBe('404684003');
    }
  });

  test('?fhir_vs=refset lists the reference sets, including language refsets', async () => {
    const got = (await engine.buildKnownValueSet('http://snomed.info/sct?fhir_vs=refset', null)).compose.include[0].concept
      .map((c) => c.code).sort();
    expect(got).toContain('900000000000509007');
    expect(got).toContain('900000000000508004');
  });
});

// tx.fhir.org, 2026-12: a picker's ECL - (<< 404684003) {{ term = (wild:"...") }}, count=8 - read
// and tested every candidate's designations: 1,357 requests in a day, 2-30 s each, 233 stalls. A
// description filter on many candidates now cuts them first to the concepts with a designation the
// term's text is in (the trigram index: compile.js termFtsQuery), then tests those as before.
describe('description filters: the full-text pre-selection', () => {
  const { termFtsQuery } = require('../../tx/sqlite-v2/engine/compile');
  const { wildTermMatcher } = require('../../tx/sct/ecl');
  const { settings } = require('../../tx/sqlite-v2/settings');
  const matchTerm = (v) => { const words = v.toLowerCase().split(/\s+/); const m = () => true; m.words = words; m.pieces = words; return m; };
  const term = (...matchers) => ({ field: 'term', neg: false, matchers });

  test('the query: the pieces of 3+ characters each term must contain; any of the terms', () => {
    expect(termFtsQuery(term(wildTermMatcher('offered a course of pharmacotherapy')))).toBe('("offered a course of pharmacotherapy")');
    expect(termFtsQuery(term(wildTermMatcher('*ectomy of *')))).toBe('("ectomy of ")');
    expect(termFtsQuery(term(wildTermMatcher('chronic*kid*')))).toBe('("chronic" AND "kid")');
    expect(termFtsQuery(term(matchTerm('heart fail')))).toBe('("heart" AND "fail")');
    expect(termFtsQuery(term(wildTermMatcher('*insomnia*'), matchTerm('sleep')))).toBe('("insomnia") OR ("sleep")');
    expect(termFtsQuery(term(wildTermMatcher('a "quoted" term')))).toBe('("a ""quoted"" term")');
    // a piece of 1 or 2 characters is passed over; a term with none left can't be pre-selected
    expect(termFtsQuery(term(wildTermMatcher('*ab*cde*')))).toBe('("cde")');
    expect(termFtsQuery(term(wildTermMatcher('*ab*')))).toBeNull();
    expect(termFtsQuery(term(wildTermMatcher('*heart*'), wildTermMatcher('*a*')))).toBeNull();
    // a character whose lower case isn't one to one splits a piece into its runs of 3+ characters
    expect(termFtsQuery(term(wildTermMatcher('*straße*')))).toBe('("stra")');
    expect(termFtsQuery(term(wildTermMatcher('*aßb*')))).toBeNull();
    expect(termFtsQuery(term(wildTermMatcher('erythrocytes >= 500/µL')))).toBe('("erythrocytes >= 500/")');
    expect(termFtsQuery(term(wildTermMatcher('ménière*')))).toBe('("ménière")');
    // nor a != , nor another field
    expect(termFtsQuery({ ...term(wildTermMatcher('*heart*')), neg: true })).toBeNull();
    expect(termFtsQuery({ field: 'language', values: ['en'] })).toBeNull();
  });

  test.each([
    '<< 404684003 {{ term = wild:"*disorder*" }}',
    '<< 404684003 {{ term = (wild:"*disorder*" wild:"*finding*") }}',
    '<< 138875005 {{ term = wild:"*dietitian*" }}',
    '<< 138875005 {{ term = "dietitian", dialect = en-us }}',
    '<< 138875005 {{ term = wild:"*a*" }}',
    '<< 138875005 {{ term != wild:"*disorder*" }}',
    '<< 138875005 {{ term = wild:"*disorder*", active = false }}',
    '<< 138875005 {{ term = wild:"*disorder*", type = fsn, language = en }}',
    '<< 138875005 {{ term = "pain" }} {{ term = wild:"*o*" }}'
  ])('%s: the same concepts, whether cut first or not', async (text) => {
    const saved = settings.descNarrowMin;
    const fts = jest.spyOn(engine.store, 'ftsDesignationConcepts');
    try {
      settings.descNarrowMin = Infinity;
      const whole = (await v2(text)).sort();
      fts.mockClear();
      settings.descNarrowMin = 0;
      const cut = (await v2(text)).sort();
      expect(cut).toEqual(whole);
      // cut by the index when the term has text to look for
      const cuttable = /term = (wild:"[^"]*[^*"]{3}|\(|"\w{3})/.test(text) && !/!=|"\*a\*"|"\*o\*"/.test(text);
      if (cuttable) expect(fts).toHaveBeenCalled();
    } finally {
      settings.descNarrowMin = saved;
      fts.mockRestore();
    }
  });
});

// tx.fhir.org, 2026-12: a term with no piece of 3 or more characters (wild:"*q*") read the
// designations of every candidate - every concept, when a refinement has more than 20,000 - in
// 2.0-2.3 s. SQL now works through the designations (evaluate.js descScanPlan, _descScan): it
// decides the rows of ASCII text, and the others are tested as before.
describe('description filters: the description scan', () => {
  const { descScanPlan } = require('../../tx/sqlite-v2/engine/evaluate');
  const { wildTermMatcher } = require('../../tx/sct/ecl');
  const { settings } = require('../../tx/sqlite-v2/settings');
  const wild = (...v) => ({ field: 'term', neg: false, matchers: v.map(wildTermMatcher) });
  const words = (v) => { const w = v.split(' '); const m = () => true; m.words = w; m.pieces = w; return m; };

  test('the plan: exact where SQL can decide every filter, else a superset; none without a term', () => {
    const uses = engine.store.uses;
    expect(descScanPlan([wild('*q*')], uses).exact).toBe(true);
    expect(descScanPlan([wild('*q*'), { field: 'active', value: false }, { field: 'language', values: ['en'] }, { field: 'type', uses: ['900000000000013009'] }], uses).exact).toBe(true);
    expect(descScanPlan([{ ...wild('*q*'), neg: true }], uses).exact).toBe(true);
    const dialect = descScanPlan([wild('*q*'), { field: 'dialect', dialects: [] }], uses);
    expect(dialect.exact).toBe(false);
    expect(dialect.where).toMatch(/LIKE/);
    expect(descScanPlan([{ field: 'term', neg: false, matchers: [words('q')] }], uses).exact).toBe(false);
    // nothing to cut: no term, a != with a dialect, a term that matches everything with a dialect
    expect(descScanPlan([{ field: 'language', values: ['en'] }], uses)).toBeNull();
    expect(descScanPlan([{ ...wild('*q*'), neg: true }, { field: 'dialect', dialects: [] }], uses)).toBeNull();
    expect(descScanPlan([wild('*'), { field: 'dialect', dialects: [] }], uses)).toBeNull();
  });

  test.each([
    '<< 138875005 {{ term = wild:"*q*" }}',
    '<< 138875005 {{ term = wild:"*a*" }}',
    '<< 138875005 {{ term = wild:"a*" }}',
    '<< 138875005 {{ term = wild:"*ab*", type = syn, language = en }}',
    '<< 138875005 {{ term = wild:"*ab*", type = fsn }}',
    '<< 138875005 {{ term = wild:"*ab*", language = es }}',
    '<< 138875005 {{ term = wild:"*ab*", active = false }}',
    '<< 138875005 {{ term = wild:"*ab*", active = true }}',
    '<< 138875005 {{ term != wild:"*a*" }}',
    '<< 138875005 {{ term = (wild:"*q*" wild:"*zz*") }}',
    '<< 138875005 {{ term = wild:"*ab*", dialect = en-gb }}',
    '<< 138875005 {{ term = "ab" }}',
    '<< 138875005 {{ term = wild:"*" }}',
    // what LIKE treats as its own, and text that isn't ASCII: LIKE leaves those to the test
    '<< 138875005 {{ term = wild:"*%*" }}',
    '<< 138875005 {{ term = wild:"*_*" }}',
    '<< 138875005 {{ term = wild:"*ü*" }}',
    '<< 138875005 {{ term = wild:"*É*" }}',
    '<< 138875005 {{ term = wild:"*é*" }}',
    '<< 138875005 {{ term != wild:"*é*" }}',
    '<< 138875005 {{ term = wild:"*-*" }}',
    '* {{ term = wild:"*q*" }}',
    '* {{ term = wild:"*é*" }}',
    '* {{ term = wild:"*É*" }}',
    '* {{ term != wild:"*É*" }}',
    '* {{ term = wild:"*ü*", active = false }}',
    '* {{ term = wild:"*ü*" }}'
  ])('%s: the same concepts, scanned or read', async (text) => {
    const saved = { ...settings };
    const scan = jest.spyOn(engine.store, 'scanDesignations');
    try {
      settings.descNarrowMin = Infinity;
      const read = (await v2(text)).sort();
      expect(scan).not.toHaveBeenCalled();
      settings.descNarrowMin = 0;
      settings.descScanShare = 0;
      settings.descScanChunk = 500;
      const scanned = (await v2(text)).sort();
      expect(scanned).toEqual(read);
      expect(scan).toHaveBeenCalled();
    } finally {
      Object.assign(settings, saved);
      scan.mockRestore();
    }
  });

  // tx.fhir.org, 2026-12: one full-text query ORing 18 terms held the event loop for 1 s
  test('the full-text pre-selection: a query a term, with a pause between', async () => {
    const saved = { ...settings };
    const fts = jest.spyOn(engine.store, 'ftsDesignationConcepts');
    try {
      settings.descNarrowMin = Infinity;
      const whole = (await v2('<< 138875005 {{ term = ("fracture" "pain" "disorder of") }}')).sort();
      settings.descNarrowMin = 0;
      fts.mockClear();
      expect((await v2('<< 138875005 {{ term = ("fracture" "pain" "disorder of") }}')).sort()).toEqual(whole);
      expect(fts.mock.calls.map((c) => c[0])).toEqual(['("fracture")', '("pain")', '("disorder")']);
    } finally {
      Object.assign(settings, saved);
      fts.mockRestore();
    }
  });

  test('text that isn\'t ASCII is found, as the test finds it', async () => {
    const saved = { ...settings };
    try {
      settings.descNarrowMin = 0;
      settings.descScanShare = 0;
      // Westphal-Strümpell syndrome (an inactive description), de Toni-Debré-Fanconi syndrome
      expect(await v2('* {{ term = wild:"*ü*", active = false }}')).toEqual(['88518009']);
      expect(await v2('* {{ term = wild:"*É*" }}')).toContain('61598006');
      expect(await v2('* {{ term = wild:"*é*" }}')).toContain('61598006');
    } finally {
      Object.assign(settings, saved);
    }
  });
});

// tx.fhir.org, 2026-12: {{ + HISTORY }} on the US and UK editions held the event loop for
// 2.4-6.3 s: each evaluation read the whole of each association refset. The index is built once
// per file, in ranges with a pause between (store.historyIndexG), and kept
// member filters on a map: only the rows needed are read (X AND ^ R {{ M ... }} by subject; a string
// column = "..." in SQL; a whole reference set once for an expression). The test map,
// 1000901000003102: 262797004 (group 1 S36.115, group 2 Y92.9) and 262798009 (group 1 S36.116)
describe('SNOMED CT ECL member filters read only the rows they need', () => {
  const R = '1000901000003102';

  test('the same answers', async () => {
    for (const [text, want] of [
      [`262797004 AND ^ ${R} {{ M mapTarget = "Y92.9" }}`, ['262797004']],
      [`262798009 AND ^ ${R} {{ M mapTarget = "Y92.9" }}`, []],
      [`^ ${R} {{ M mapTarget = "Y92.9" }} AND 262797004`, ['262797004']],
      [`(^ ${R} {{ M mapTarget = "Y92.9" }}) AND (262797004)`, ['262797004']],
      [`(262797004 AND ^ ${R} {{ M mapTarget = "S36.115" }}) OR (262798009 AND ^ ${R} {{ M mapTarget = "S36.116" }})`, ['262797004', '262798009']],
      [`(262797004 AND ^ ${R} {{ M mapTarget = "S36.116" }}) OR (262798009 AND ^ ${R} {{ M mapTarget = "S36.115" }})`, []],
      // the filters apply to one row: group 2 is Y92.9, group 1 isn't
      [`262797004 AND ^ ${R} {{ M mapGroup = #2, mapTarget = "Y92.9" }}`, ['262797004']],
      [`262797004 AND ^ ${R} {{ M mapGroup = #1, mapTarget = "Y92.9" }}`, []],
      [`^ ${R} {{ M mapTarget = ("Y92.9" "S36.116") }}`, ['262797004', '262798009']],
      [`^ ${R} {{ M mapTarget != "Y92.9" }}`, ['262797004', '262798009']],
      // many concepts on the other side: the whole map is read, as before
      [`<< 138875005 AND ^ ${R} {{ M mapTarget = "Y92.9" }}`, ['262797004']]
    ]) {
      expect([text, (await v2(text)).sort()]).toEqual([text, want]);
    }
  });

  // tx.fhir.org, 2026-12: ^ 447562003 {{ M mapTarget >= "I50", mapTarget < "I51" }}, a range of
  // ICD-10 codes, read and decoded the whole map for each term of an expression (1.6 s each)
  test('a string column < (<=, >, >=) "...": the rows in range, in SQL, when SQL orders the value as the filter does', async () => {
    const S = engine.store;
    const reads = jest.spyOn(S, 'refsetMemberRows');
    const texts = [
      [`^ ${R} {{ M mapTarget >= "S36", mapTarget < "S37" }}`, ['262797004', '262798009']],
      [`^ ${R} {{ M mapTarget >= "Y" }}`, ['262797004']],
      [`^ ${R} {{ M mapTarget > "S36.115", mapTarget < "S36.2" }}`, ['262798009']],
      [`^ ${R} {{ M mapTarget <= "S36.115" }}`, ['262797004']],
      [`^ ${R} {{ M mapTarget < "A" }}`, []],
      [`^ ${R} {{ M mapGroup = #1, mapTarget >= "S36.116" }}`, ['262798009']],
      [`(^ ${R} {{ M mapTarget >= "S36", mapTarget < "S36.116" }}) OR (^ ${R} {{ M mapTarget >= "Y92", mapTarget < "Y93" }})`, ['262797004']],
      // not in SQL: lower case, '_' (the filter orders them otherwise)
      [`^ ${R} {{ M mapTarget >= "s36" }}`, null],
      [`^ ${R} {{ M mapTarget >= "S36_" }}`, null]
    ];
    try {
      for (const [text, want] of texts) {
        reads.mockClear();
        const got = (await v2(text)).sort();
        if (want) expect([text, got]).toEqual([text, want]);
        const ranges = reads.mock.calls.flatMap((c) => (c[2] && c[2].fieldRanges) || []);
        if (want) expect(ranges.length).toBeGreaterThan(0);
        else expect(ranges).toEqual([]);
      }
    } finally {
      reads.mockRestore();
    }
    // the same answers with every row read and tested
    const original = S.refsetMemberRows.bind(S);
    const all = jest.spyOn(S, 'refsetMemberRows').mockImplementation((rid, subject, opts = {}) => {
      const rest = { ...opts };
      delete rest.fieldRanges;
      return original(rid, subject, rest);
    });
    try {
      for (const [text, want] of texts) {
        if (want) expect([text, (await v2(text)).sort()]).toEqual([text, want]);
      }
    } finally {
      all.mockRestore();
    }
  });

  // tx.fhir.org, 2026-12: ^ 447562003 {{ M mapGroup = #2 }}, {{ M mapCategoryId = 447639009 }},
  // {{ M correlationId != 447561005 }} read and decoded the whole ICD-10 map, 1-4.4 s each
  test('numbers, concepts (when few) and target != ...: the rows chosen in SQL, as the filters would', async () => {
    const S = engine.store;
    const texts = [
      [`^ ${R} {{ M mapGroup = #2 }}`, ['262797004'], 'fieldNumbers'],
      [`^ ${R} {{ M mapGroup > #1 }}`, ['262797004'], 'fieldNumbers'],
      [`^ ${R} {{ M mapGroup != #2 }}`, ['262797004', '262798009'], 'fieldNumbers'],
      [`^ ${R} {{ M mapGroup >= #2, mapPriority <= #1 }}`, ['262797004'], 'fieldNumbers'],
      [`^ ${R} {{ M mapGroup < #1 }}`, [], 'fieldNumbers'],
      [`^ ${R} {{ M mapCategoryId = 447637006 }}`, ['262797004', '262798009'], 'fieldNodes'],
      [`^ ${R} {{ M mapCategoryId != 447637006 }}`, [], 'fieldNodes'],
      [`^ ${R} {{ M correlationId != 447561005 }}`, [], 'targetNotIn'],
      [`^ ${R} {{ M correlationId != 447637006 }}`, ['262797004', '262798009'], 'targetNotIn'],
      [`262797004 AND ^ ${R} {{ M mapGroup = #2, mapCategoryId = 447637006 }}`, ['262797004'], 'fieldNumbers']
    ];
    const reads = jest.spyOn(S, 'refsetMemberRows');
    try {
      for (const [text, want, opt] of texts) {
        reads.mockClear();
        expect([text, (await v2(text)).sort()]).toEqual([text, want]);
        expect([text, reads.mock.calls.some((c) => c[2] && c[2][opt])]).toEqual([text, true]);
      }
    } finally {
      reads.mockRestore();
    }
    // the same answers with every row read and tested
    const original = S.refsetMemberRows.bind(S);
    const all = jest.spyOn(S, 'refsetMemberRows').mockImplementation((rid, subject, opts = {}) => {
      const rest = { ...opts };
      delete rest.fieldNumbers;
      delete rest.fieldNodes;
      delete rest.targetNotIn;
      return original(rid, subject, rest);
    });
    try {
      for (const [text, want] of texts) expect([text, (await v2(text)).sort()]).toEqual([text, want]);
    } finally {
      all.mockRestore();
    }
  });

  test('numbers and concepts in SQL: a value of another kind (text) is left to the filter', () => {
    const S = engine.store;
    const rid = S.idOf(R);
    const group = S.refsetFieldIndex(rid, 'mapGroup');
    const category = S.refsetFieldIndex(rid, 'mapCategoryId');
    const n = (opts) => S.refsetMemberRows(rid, null, { raw: true, ...opts }).length;
    expect(n({ fieldNumbers: [{ index: group.index, op: '=', value: 2 }] })).toBe(1);
    expect(n({ fieldNumbers: [{ index: group.index, op: '>=', value: 1 }] })).toBe(3);
    const cat = S.idOf('447637006');
    expect(n({ fieldNodes: [{ index: category.index, op: '=', ids: [cat] }] })).toBe(3);
    expect(n({ fieldNodes: [{ index: category.index, op: '!=', ids: [cat] }] })).toBe(0);
    // a column holding text: every row comes back, for the filter (the rule column)
    const rule = S.refsetFieldIndex(rid, 'mapRule');
    expect(n({ fieldNumbers: [{ index: rule.index, op: '=', value: 2 }] })).toBe(3);
    expect(n({ fieldNodes: [{ index: rule.index, op: '=', ids: [cat] }] })).toBe(3);
  });

  test('a range on a string column: the store returns every row SQL can\'t order, for the filter to decide', () => {
    const S = engine.store;
    const rid = S.idOf(R);
    const col = S.refsetFieldIndex(rid, 'mapTarget');
    const concepts = (ranges) => [...new Set(S.refsetMemberRows(rid, null, { raw: true, fieldRanges: ranges }).map((r) => S.codeOf ? S.codeOf(r.concept_id) : r.concept_id))].sort();
    // S36.116 (262798009) and Y92.9 (262797004); S36.115 (262797004) is not in range
    expect(concepts([{ index: col.index, op: '>=', value: 'S36.116' }]).length).toBe(2);
    expect(S.refsetMemberRows(rid, null, { raw: true, fieldRanges: [{ index: col.index, op: '>=', value: 'S36.116' }] }).length).toBe(2);
    expect(concepts([{ index: col.index, op: '<', value: 'A' }])).toEqual([]);
  });

  test('X AND ^ R {{ M ... }}: the rows about X alone; a string column = "...": the rows with it, in SQL', async () => {
    const S = engine.store;
    const reads = jest.spyOn(S, 'refsetMemberRows');
    try {
      await v2(`(262797004 AND ^ ${R} {{ M mapGroup = #2 }}) OR (262798009 AND ^ ${R} {{ M mapGroup = #1 }})`);
      expect(reads.mock.calls.map(c => c[2].subjects)).toEqual([[S.idOf('262797004')], [S.idOf('262798009')]]);
      reads.mockClear();
      await v2(`^ ${R} {{ M mapTarget = "Y92.9", mapGroup = #2 }}`);
      expect(reads.mock.calls.map(c => c[2].fieldEquals)).toEqual([[{ index: 6, values: ['Y92.9'] }]]);
      reads.mockClear();
      // not in SQL: a value that looks like a number, or isn't ASCII (the filter compares them as text)
      await v2(`^ ${R} {{ M mapTarget = "123" }} OR ^ ${R} {{ M mapTarget = "Y92.é" }}`);
      expect(reads.mock.calls.every(c => !c[2].fieldEquals)).toBe(true);
    } finally {
      reads.mockRestore();
    }
  });

  test('compiling reads no rows: the evaluator reads them, a range of concepts at a time, or the candidates\' alone', async () => {
    const S = engine.store;
    const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
    const reads = jest.spyOn(S, 'refsetMemberRows');
    try {
      const c = new Compiler({ store: S, grammar: engine.grammarRules });
      const node = c.ecl(`(^ ${R} {{ M mapGroup = #1 }}) OR (^ ${R} {{ M mapGroup = #2, mapCategoryId = << 138875005 }}) OR (262797004 AND ^ ${R} {{ M mapPriority = #1 }})`);
      expect(reads).not.toHaveBeenCalled();
      expect(JSON.stringify(node)).toContain('"t":"member"');
      // evaluated: every read a range of concepts, or some concepts
      const got = await v2(`(^ ${R} {{ M mapGroup = #1 }}) OR (^ ${R} {{ M mapGroup = #2, mapCategoryId = << 138875005 }})`);
      expect(got.sort()).toEqual(['262797004', '262798009']);
      expect(reads.mock.calls.length).toBeGreaterThan(0);
      for (const call of reads.mock.calls) expect(!!(call[2].concepts || call[2].subjects)).toBe(true);
      // and over candidates few enough to probe (<< 404684003, found while evaluating): theirs alone
      reads.mockClear();
      expect(await v2(`<< 404684003 AND ^ ${R} {{ M mapGroup = #2 }}`)).toEqual(['262797004']);
      expect(reads.mock.calls.length).toBeGreaterThan(0);
      for (const call of reads.mock.calls) expect(Array.isArray(call[2].subjects)).toBe(true);
    } finally {
      reads.mockRestore();
    }
  });

  test('a member filter\'s reading pauses between its statements', async () => {
    const S = engine.store;
    const { settings } = require('../../tx/sqlite-v2/settings');
    const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
    const { Evaluator } = require('../../tx/sqlite-v2/engine/evaluate');
    const saved = [settings.memberRangeChunk, settings.memberSubjectsChunk];
    try {
      settings.memberRangeChunk = Math.ceil((S.hi + 1) / 10);
      settings.memberSubjectsChunk = 1;
      const c = new Compiler({ store: S, grammar: engine.grammarRules });
      let pauses = 0;
      const pause = async () => { pauses++; };
      const all = await new Evaluator(S).matAsync(c.ecl(`^ ${R} {{ M mapGroup = #1 }}`), pause);
      expect(all.toArray().map(id => S.codesOfNodes([id]).get(id)).sort()).toEqual(['262797004', '262798009']);
      expect(pauses).toBeGreaterThanOrEqual(9);
      pauses = 0;
      const some = await new Evaluator(S).matAsync(c.ecl(`(262797004 OR 262798009) AND ^ ${R} {{ M mapGroup = #1 }}`), pause);
      expect(some.size).toBe(2);
      expect(pauses).toBeGreaterThanOrEqual(1);
    } finally {
      [settings.memberRangeChunk, settings.memberSubjectsChunk] = saved;
    }
  });

  test('the member filter\'s checks are still made compiling: no such field, the wrong type, an operator', async () => {
    const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
    const c = new Compiler({ store: engine.store, grammar: engine.grammarRules });
    expect(() => c.ecl(`^ ${R} {{ M nothing = "x" }}`)).toThrow(/has no field named nothing/);
    expect(() => c.ecl(`^ ${R} {{ M mapTarget = << 138875005 }}`)).toThrow(/is not a concept field/);
    expect(() => c.ecl(`^ ${R} {{ M mapTarget = #1 }}`)).toThrow(/is not a numeric field/);
  });

  test('refsetMemberRows chooses by subject and string column in SQL as the filter would', () => {
    const S = engine.store;
    const rid = S.idOf(R);
    const all = S.refsetMemberRows(rid, null, { raw: true });
    const only = (rows) => rows.map(r => [r.concept_id, r.f[4]]);
    expect(only(S.refsetMemberRows(rid, null, { raw: true, fieldEquals: [{ index: 6, values: ['Y92.9', 'S36.116'] }] })))
      .toEqual(only(all.filter(r => ['Y92.9', 'S36.116'].includes(r.f[4]))));
    expect(only(S.refsetMemberRows(rid, null, { raw: true, subjects: [S.idOf('262797004')] })))
      .toEqual(only(all.filter(r => r.concept_id === S.idOf('262797004'))));
    expect(only(S.refsetMemberRows(rid, null, { raw: true, subjects: [S.idOf('262797004')], fieldEquals: [{ index: 6, values: ['S36.116'] }] }))).toEqual([]);
    expect(S.refsetFieldIndex(rid, 'mapTarget')).toEqual({ index: 6, type: 's' });
    expect(S.refsetFieldIndex(rid, 'MAPTARGET')).toEqual({ index: 6, type: 's' });
    expect(S.refsetFieldIndex(rid, 'mapCategoryId')).toEqual({ index: 7, type: 'c' });
    expect(S.refsetFieldIndex(rid, 'correlationId')).toBeNull();
    expect(S.refsetFieldIndex(rid, 'nothing')).toBeNull();
    expect(() => S.refsetMemberRows(rid, null, { raw: true, fieldEquals: [{ index: '1); DROP', values: ['x'] }] })).toThrow();
  });
});

describe('SNOMED CT ECL {{ + HISTORY }}', () => {
  test('adds the inactive concepts associated with the selection', async () => {
    expect(await ecl(engine, '<< 74400008 {{ + HISTORY }}')).toContain('307530000');
  });

  test('the indexes kept for a file are counted, with their size, and can be dropped (the caches page)', async () => {
    const S = engine.store;
    expect(storesOpen()).toContain(S);
    const before = await ecl(engine, '<< 74400008 {{ + HISTORY }}');
    const stats = S.historyIndexStats();
    expect(stats.count).toBeGreaterThan(0);
    expect(stats.bytes).toBeGreaterThan(0);
    expect(S.dropHistoryIndexes()).toBe(stats.bytes);
    expect(S.historyIndexStats()).toEqual({ count: 0, bytes: 0 });
    // built again when next needed: the same answer
    expect(await ecl(engine, '<< 74400008 {{ + HISTORY }}')).toEqual(before);
    expect(S.historyIndexStats().count).toBe(stats.count);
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

describe('SNOMED CT ECL reversed is-a (triage B6)', () => {
  test('R 116680003 |Is a| = X is X\'s parents; 116680003 = X its children', async () => {
    for (const x of ['126081001', '763158003', '105590001']) {
      const parents = await v2('* : R 116680003 = ' + x);
      expect(new Set(parents)).toEqual(new Set(await v2('>! ' + x)));
      expect(parents.length).toBeGreaterThan(0);
      expect(new Set(await v2('* : 116680003 = ' + x))).toEqual(new Set(await v2('<! ' + x)));
    }
  });
});

describe('SNOMED CT ECL brackets with nothing else in them', () => {
  test('(X) is X: the same codes, in the same order', async () => {
    for (const [bracketed, plain] of [['<< (*)', '<< *'], ['< ((*))', '< *'], ['<! (*)', '<! *'], ['(*)', '*'],
      ['<< (404684003)', '<< 404684003'], ['< (404684003)', '< 404684003'], ['>> (126081001)', '>> 126081001']]) {
      const got = await v2(bracketed);
      expect([bracketed, got.length > 0]).toEqual([bracketed, true]);
      expect(got).toEqual(await v2(plain));
    }
  });

  test('<< (*) and < (*) compile as every concept, not a hierarchy probe of each', () => {
    const c = new Compiler({ store: engine.store, grammar: {} });
    expect(c.ecl('<< (*)')).toEqual(c.ecl('<< *'));
    expect(c.ecl('<< (*)')).toEqual({ t: 'all' });
    expect(c.ecl('< ((*))')).toEqual(c.ecl('< *'));
    expect(c.ecl('< (404684003)')).toEqual(c.ecl('< 404684003'));
    // brackets that hold more than the expression stay as they were
    expect(c.ecl('<< (* {{ C active = true }})')).not.toEqual(c.ecl('<< *'));
  });
});

describe('SNOMED CT ECL the engine hands to main\'s ECL (sct-main-ecl.js)', () => {
  test('evaluated by main\'s (async) ECL first, then compiled', async () => {
    const texts = ['< 404684003 : { [1..1] 363698007 = << 123037004 }', '< 404684003 : { [0..1] 363698007 = * }'];
    for (const text of texts) {
      const want = await v2(text);
      expect([text, want.length > 0]).toEqual([text, true]);
      // the engine did not evaluate it: main's result is kept for the file
      expect(engine.store._mainEcl && engine.store._mainEcl.has(text)).toBe(true);
    }
  });

  test('member filters {{ M ... }} inside fallback ECL (getMemberKindsAndValues / getMember)', async () => {
    // Role-group OR / cardinality / != triggers eclFallback to sct-main-ecl.js; inside it,
    // cs-snomed.js indexes = filters on integer/string member fields via getMemberKindsAndValues + getMember.
    const positiveCases = [
      '(< 404684003 : { [1..2] 363698007 = << 123037004 OR 116676008 = * }) OR (^ 1000901000003102 {{ M mapGroup = #1, mapPriority = #1 }})',
      '(< 404684003 : { [1..2] 363698007 != << 123037004 OR 363698007 != (^ 1000901000003102 {{ M mapGroup = #1, mapPriority = #1 }}) })',
      '(< 404684003 : { [1..2] 363698007 = << 123037004 OR 116676008 = * }) OR (^ 1000901000003102 {{ M mapTarget = "S36.115" }})',
      '(^ 1000901000003102 {{ M mapGroup = #2, mapTarget = "Y92.9" }}) : { [0..1] 363698007 = * }'
    ];
    // (only the part of an expression the engine can't evaluate is handed to main's ECL, so the
    // member filters outside that part are the engine's: each expression is also evaluated by
    // main's ECL as a whole, here, which is where its member filters run - and the answers agree)
    const { evaluateEcl } = require('../../tx/sqlite-v2/sct-main-ecl');
    const main = async (text) => engine.store.codesOf((await evaluateEcl(engine.store, text, op)).toArray()).map(String).sort();
    for (const text of positiveCases) {
      const want = await v2(text);
      expect([text, want.length > 0]).toEqual([text, true]);
      expect([text, await main(text)]).toEqual([text, [...want].sort()]);
    }
    expect(await v2('(^ 1000901000003102 {{ M mapGroup = #2, mapTarget = "Y92.9" }}) : { [0..1] 363698007 = * }')).toEqual(['262797004']);

    // Empty-result case matching Seed 7 shape
    const emptyCase = '(^ 1000901000003102 {{ M mapGroup = #1, mapPriority = #1 }}) : { [1..2] 363698007 != * OR 116676008 != (^ 1000901000003102 {{ M mapGroup = #1, mapPriority = #1 }}) }, { 363698007 = 1000901000003102 }';
    expect(await v2(emptyCase)).toEqual([]);
    expect(await main(emptyCase)).toEqual([]);
  });

  test('a request stopped while main\'s ECL evaluates (out of time, the client gone): 422 too-costly, and not kept for the next request', async () => {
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
      expect([how, await stopped(engine, how)]).toEqual([how, expect.objectContaining({ cause: 'too-costly', status: 422 })]);
      expect(engine.store._mainEcl && engine.store._mainEcl.has(text)).toBeFalsy();
    }
    // the next request evaluates it
    expect((await v2(text)).length).toBeGreaterThan(0);
    expect(engine.store._mainEcl.has(text)).toBe(true);
  });

  test('main\'s ECL results kept stay within eclCacheMaxConcepts, every file\'s together; one bigger is not kept', async () => {
    const M = require('../../tx/sqlite-v2/sct-main-ecl');
    const was = M.keptResults.maxConcepts;
    const texts = ['< 404684003 : { [1..1] 363698007 = << 123037004 }', '< 404684003 : { [0..1] 363698007 = * }'];
    try {
      M.keptResults.clear();
      const sizes = [];
      for (const t of texts) sizes.push((await M.resolveMainEcl(engine.store, t)).order.length);
      expect(sizes.every((n) => n > 0)).toBe(true);
      expect(M.keptResults.total).toBe(sizes[0] + sizes[1]);
      // room for the larger only: the least recently used goes
      M.keptResults.clear();
      M.keptResults.maxConcepts = Math.max(...sizes);
      for (const t of texts) await M.resolveMainEcl(engine.store, t);
      expect(M.keptResults.total).toBeLessThanOrEqual(M.keptResults.maxConcepts);
      expect(M.mainEclResult(engine.store, texts[1])).toBeDefined();
      if (sizes[0] + sizes[1] > M.keptResults.maxConcepts) expect(M.mainEclResult(engine.store, texts[0])).toBeUndefined();
      // one bigger than the limit: given to the request, not kept
      M.keptResults.clear();
      M.keptResults.maxConcepts = 1;
      const r = await M.resolveMainEcl(engine.store, texts[1]);
      expect(r.order.length).toBe(sizes[1]);
      expect([M.keptResults.size, M.mainEclResult(engine.store, texts[1])]).toEqual([0, undefined]);
    } finally {
      M.keptResults.maxConcepts = was;
      M.keptResults.clear();
    }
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
