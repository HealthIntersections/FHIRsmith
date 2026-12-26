'use strict';

// Tests for SNOMED CT sqlite-v2 ECL refinement hardening (cooperative opContext
// deadline/yielding) and batched/bounded wildcard refinement evaluation semantics.

const fs = require('fs');
const path = require('path');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const { evaluateEcl } = require('../../tx/sqlite-v2/sct-main-ecl');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { Languages } = require('../../library/i18n/languages');
const { TestUtilities } = require('../test-utilities');
const { tmpDir } = require('../helpers/sqlite-v2-test-helpers');

/**
 * Build a small SNOMED-shaped sqlite-v2 store with concepts, is-a hierarchy,
 * grouped/ungrouped concept attributes, and concrete numeric attributes so
 * every wildcard refinement shape has an exact, known ground truth.
 */
function buildMiniSnomed(dbPath) {
  const b = new TerminologyBuilder(dbPath, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: 'http://snomed.info/sct', version: 'http://snomed.info/sct/900000000000207008/version/20260701' });
  b.reading({
    meta: { grammar: 'snomed' },
    filters: [{ code: 'constraint', operators: ['='], reads: 'grammar' }]
  });

  const isa = b.property({ code: '116680003', shape: 'link', subsumption: true, refinable: true, byTarget: true, attribute: true });
  const site = b.property({ code: '363698007', shape: 'link', refinable: true, wildcard: true, byTarget: true, attribute: true });
  const morph = b.property({ code: '116676008', shape: 'link', refinable: true, wildcard: true, byTarget: true, attribute: true });
  const revAttr = b.property({ code: '363713009', shape: 'link', refinable: true, wildcard: true, byTarget: true, attribute: true });
  const strength = b.property({ code: '1142135004', shape: 'literal', fhirType: 'decimal', refinable: true, wildcard: true, attribute: true });

  const c = {
    root: b.concept('138875005', { active: true, display: 'SNOMED CT Concept' }),
    isaAttr: b.concept('116680003', { active: true, display: 'Is a' }),
    siteAttr: b.concept('363698007', { active: true, display: 'Finding site' }),
    morphAttr: b.concept('116676008', { active: true, display: 'Associated morphology' }),
    revAttrC: b.concept('363713009', { active: true, display: 'Has interpretation' }),
    strAttr: b.concept('1142135004', { active: true, display: 'Has presentation strength numerator value' }),

    // Value concepts
    body: b.concept('123037004', { active: true, display: 'Body structure' }),
    lung: b.concept('39607008', { active: true, display: 'Lung structure' }),
    heart: b.concept('80891009', { active: true, display: 'Heart structure' }),
    edema: b.concept('79654002', { active: true, display: 'Edema' }),
    ulcer: b.concept('56208002', { active: true, display: 'Ulcer' }),
    otherVal: b.concept('9990001', { active: true, display: 'Other value' }),

    // Clinical concepts with varied role groups, cardinalities, reverse targets, and literals
    // c1: group 1 has site=lung, morph=edema; group 2 has site=heart, morph=ulcer
    c1: b.concept('100001001', { active: true, display: 'Concept 1 (2 groups)' }),
    // c2: group 1 has site=lung AND site=heart (2 site occurrences in one group); morph=edema
    c2: b.concept('100001002', { active: true, display: 'Concept 2 (2 sites in group 1)' }),
    // c3: group 0 (ungrouped) site=otherVal, morph=ulcer — must NOT match { ... } role-group constraints
    c3: b.concept('100001003', { active: true, display: 'Concept 3 (ungrouped only)' }),
    // c4: group 1 has revAttr -> c1 (so c1 has inbound revAttr from c4 in group 1!), plus strength=10
    c4: b.concept('100001004', { active: true, display: 'Concept 4 (reverse source + concrete)' }),
    // c5: group 1 has site=otherVal, strength=2; group 2 has morph=edema; group 3 has morph=ulcer (3 groups)
    c5: b.concept('100001005', { active: true, display: 'Concept 5 (3 groups + concrete)' }),
    // c6: no attribute links at all (only is-a root)
    c6: b.concept('100001006', { active: true, display: 'Concept 6 (plain)' })
  };

  // Hierarchy
  for (const x of [c.body, c.edema, c.ulcer, c.otherVal, c.c1, c.c2, c.c3, c.c4, c.c5, c.c6]) {
    b.link(x, isa, c.root, { group: 0 });
  }
  b.link(c.lung, isa, c.body, { group: 0 });
  b.link(c.heart, isa, c.body, { group: 0 });

  // c1: 2 role groups
  b.link(c.c1, site, c.lung, { group: 1 });
  b.link(c.c1, morph, c.edema, { group: 1 });
  b.link(c.c1, site, c.heart, { group: 2 });
  b.link(c.c1, morph, c.ulcer, { group: 2 });

  // c2: 1 role group with 2 finding sites (lung, heart) + morph=edema
  b.link(c.c2, site, c.lung, { group: 1 });
  b.link(c.c2, site, c.heart, { group: 1 });
  b.link(c.c2, morph, c.edema, { group: 1 });

  // c3: ungrouped (group 0) only
  b.link(c.c3, site, c.otherVal, { group: 0 });
  b.link(c.c3, morph, c.ulcer, { group: 0 });

  // c4: group 1 revAttr -> c1 (c1 gets inbound revAttr in group 1), concrete strength=10 in group 1
  b.link(c.c4, revAttr, c.c1, { group: 1 });
  b.literal(c.c4, strength, 10, { group: 1 });

  // c5: 3 role groups + concrete strength=2 in group 1
  b.link(c.c5, site, c.otherVal, { group: 1 });
  b.literal(c.c5, strength, 2, { group: 1 });
  b.link(c.c5, morph, c.edema, { group: 2 });
  b.link(c.c5, morph, c.ulcer, { group: 3 });

  // Extra filler concepts to ensure N+1 vs batched SQL is unmistakably measurable
  for (let i = 0; i < 60; i++) {
    const f = b.concept(String(200000000 + i), { active: true, display: `Filler ${i}` });
    b.link(f, isa, c.root, { group: 0 });
  }

  b.finish();
  return c;
}

describe('SNOMED sqlite-v2 ECL refinement hardening and batched evaluation', () => {
  let dir, dbPath, store, factory, op;

  beforeAll(async () => {
    dir = tmpDir('sqlite-v2-ecl-hardening-');
    dbPath = path.join(dir, 'mini-snomed.db');
    buildMiniSnomed(dbPath);
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    op = new OperationContext('en', await TestUtilities.loadTranslations(langDefs));
    store = openStore(dbPath);
    factory = await loadSqliteV2Factory(op.i18n, dbPath);
  });

  afterAll(async () => {
    if (factory) await factory.close();
    if (store) store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  const evalCodes = async (ecl, ctx = op) => {
    const bm = await evaluateEcl(store, ecl, ctx);
    const rows = store.conceptRows(bm.toArray());
    return bm.toArray().map((id) => rows.get(id).code).sort();
  };

  describe('Wildcard focus (*) refinement correctness', () => {
    test('cardinality + negation inside group excludes ungrouped (group=0) links', async () => {
      // Only c5 has a grouped (group>0) site != <<body (otherVal in group 1); c3 is group 0 only
      expect(await evalCodes('* : { [1..1] 363698007 != << 123037004 }')).toEqual(['100001005']);
      // Exact cardinality [2..2] inside a group matches c2 (lung + heart in group 1), not c1 (1 per group)
      expect(await evalCodes('* : { [2..2] 363698007 = << 123037004 }')).toEqual(['100001002']);
      // [0..*] inside a group matches every concept that has at least one active role group (c1, c2, c4, c5)
      expect(await evalCodes('* : { [0..*] 363698007 = << 123037004 }')).toEqual([
        '100001001', '100001002', '100001004', '100001005'
      ]);
    });

    test('group cardinality [1..2] { * != <<V } counts matching role groups accurately', async () => {
      // c1 has 2 groups with a non-body attr (morph=edema in g1, morph=ulcer in g2) -> 2 groups (matches [1..2])
      // c2 has 1 group with morph=edema -> 1 group (matches [1..2])
      // c4 has 1 group with revAttr=c1 (not in <<body) -> 1 group (matches [1..2])
      // c5 has 3 groups (g1 site=otherVal, g2 morph=edema, g3 morph=ulcer) -> 3 groups (excluded by [1..2]!)
      expect(await evalCodes('* : [1..2] { * != << 123037004 }')).toEqual([
        '100001001', '100001002', '100001004'
      ]);
      // Exact [3..3] picks only c5
      expect(await evalCodes('* : [3..3] { * != << 123037004 }')).toEqual(['100001005']);
    });

    test('reverse (R) attributes with =, !=, cardinality, and OR of groups', async () => {
      // c4 has group-1 revAttr -> c1; no other concept has inbound revAttr from c4
      expect(await evalCodes('* : { R * = 100001004 }')).toEqual(['100001001']);
      // c3 only has group-0 links, so { R * = c3 } must be empty
      expect(await evalCodes('* : { R * = 100001003 }')).toEqual([]);
      // Combined reverse != + forward cardinality in one group OR another group with !=
      expect(await evalCodes(
        '* : { [1..1] R 363713009 != 100001002 , [1..1] 116676008 = 79654002 } OR { 116676008 != 79654002 }'
      )).toEqual(['100001001', '100001005']);
      // Ungrouped reverse with cardinality [0..0] matches all concepts except c1
      const allCount = store.conceptCount;
      expect((await evalCodes('* : [0..0] R 363713009 = 100001004')).length).toBe(allCount - 1);
      // Reverse is-a (R 116680003 = lung) returns lung's direct parent (body)
      expect(await evalCodes('* : R 116680003 = 39607008')).toEqual(['123037004']);
    });

    test('disjunction (OR) inside groups and concrete comparisons inside groups', async () => {
      expect(await evalCodes('* : { [2..2] 363698007 = << 123037004 OR 116676008 = 56208002 }')).toEqual([
        '100001001', '100001002', '100001005'
      ]);
      expect(await evalCodes('* : { 1142135004 > #5 }')).toEqual(['100001004']);
      expect(await evalCodes('* : { [1..1] 1142135004 <= #5 }')).toEqual(['100001005']);
    });

    // tx.fhir.org, 2026-12: each request with a concrete value read the whole edition's concrete
    // values (the UK edition: 1-3.6 s, holding the event loop for up to 2 s)
    test('concrete values: those of the candidates are read, a chunk at a time, not the edition\'s', async () => {
      const whole = jest.spyOn(store, 'literalRows');
      const some = jest.spyOn(store, 'literalRowsOf');
      try {
        expect(await evalCodes('* : { 1142135004 > #5 }')).toEqual(['100001004']);
        expect(await evalCodes('* : { [1..1] 1142135004 <= #5 }')).toEqual(['100001005']);
        expect(whole).not.toHaveBeenCalled();
        expect(some).toHaveBeenCalled();
        for (const [, ids] of some.mock.calls) expect(ids.length).toBeLessThanOrEqual(store.conceptCount);
      } finally {
        whole.mockRestore();
        some.mockRestore();
      }
    });

    test('avoids N+1 per-concept SQLite queries on wildcard refinements', async () => {
      const conceptRowsSpy = jest.spyOn(store, 'conceptRows');
      const linksFromSpy = jest.spyOn(store, 'linksFrom');
      const literalsOfSpy = jest.spyOn(store, 'literalsOf');
      try {
        await evaluateEcl(store, '* : { [1..1] 363698007 != << 123037004 }', op);
        await evaluateEcl(store, '* : [1..2] { * != << 123037004 }', op);
        await evaluateEcl(store, '* : { R * = 100001004 }', op);
        expect(conceptRowsSpy).not.toHaveBeenCalled();
        expect(linksFromSpy).not.toHaveBeenCalled();
        expect(literalsOfSpy).not.toHaveBeenCalled();
      } finally {
        conceptRowsSpy.mockRestore();
        linksFromSpy.mockRestore();
        literalsOfSpy.mockRestore();
      }
    });
  });

  describe('Cooperative opContext deadline & yielding hardening', () => {
    test('OperationContext.checkAndYield enforces deadline on first yield interval even under CHECK_FREQUENCY', async () => {
      const ctx = new OperationContext(new Languages(), null, 'deadline-test', 0.005);
      // Reset shared counter well below CHECK_FREQUENCY (100)
      OperationContext._checkCounter = 0;
      const start = performance.now();
      while (performance.now() - start < 20) {
        // burn > YIELD_INTERVAL (10ms) and > timeLimit (5ms)
      }
      await expect(ctx.checkAndYield('test:yield-deadline')).rejects.toMatchObject({
        cause: 'too-costly',
        statusCode: 422
      });
    });

    test('expired deadline or abandoned client aborts wildcard ECL promptly with 422 too-costly', async () => {
      const exprs = [
        '* : { [1..1] 363698007 != << 123037004 }',
        '* : [1..2] { * != << 123037004 }',
        '* : { R * = 100001004 }'
      ];
      for (const ecl of exprs) {
        for (const mode of ['timeout', 'abandoned']) {
          const ctx = new OperationContext('en', op.i18n, `abort-${mode}`, 20);
          if (mode === 'abandoned') {
            ctx.markClientGone();
          } else {
            ctx.timeLimit = -1;
            OperationContext._checkCounter = 1000;
          }
          const p = await factory.build(ctx, []);
          const prep = await p.getPrepContext(true, null);
          await expect(p.filter(prep, true, 'constraint', '=', ecl)).rejects.toMatchObject({
            cause: 'too-costly',
            statusCode: 422
          });
          // Failed request must not poison the per-file main-ECL cache
          expect(factory.store._mainEcl && factory.store._mainEcl.has(ecl)).toBeFalsy();
        }
      }
    });

    test('wildcard refinement evaluation calls checkAndYield cooperatively', async () => {
      const ctx = new OperationContext(new Languages(), null, 'yield-check', 20);
      const yieldSpy = jest.spyOn(ctx, 'checkAndYield');
      try {
        const bm = await evaluateEcl(store, '* : [1..2] { * != << 123037004 }', ctx);
        expect(bm.size).toBe(3);
        expect(yieldSpy).toHaveBeenCalled();
      } finally {
        yieldSpy.mockRestore();
      }
    });
  });
});
