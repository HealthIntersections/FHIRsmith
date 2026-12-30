'use strict';

// SNOMED CT on sqlite-v2: post-coordination (tx/sqlite-v2/sct-native.js) - an expression is located,
// rendered, checked against the MRCM and subsumed as main does, from the file - and ECL the engine
// refuses, run by main's ECL over the file (tx/sqlite-v2/sct-main-ecl.js). Test edition: the RF2 in tx/data/snomed.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { mergeSnapshot } = require('../helpers/sqlite-v2-test-helpers');

const SRC = path.resolve(__dirname, '../../tx/data/snomed');
let dir, factory, op;

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-sct-postcoord-'));
  mergeSnapshot(SRC, path.join(dir, 'Snapshot'));
  await importSnomedV2({ source: path.join(dir, 'Snapshot'), dest: path.join(dir, 'test.db'), edition: '31000003106', version: '20250909',
    versionUri: 'http://snomed.info/xsct/31000003106/version/20250909', overwrite: true, log: () => {} });
  op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
  factory = new SnomedV2Factory(op.i18n, path.join(dir, 'test.db'));
  await factory.load();
}, 120000);

afterAll(() => {
  if (factory) factory.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

describe('sqlite-v2 SNOMED CT post-coordination (native) and ECL fallback', () => {
  test('an expression is located and displayed as main renders it', async () => {
    const p = await factory.build(op, []);
    const r = await p.locate('128241005:{363698007=181268008}');
    expect(r.context).toBeTruthy();
    expect(await p.display(r.context)).toBe('128241005|Inflammatory disease of liver|:{363698007|Finding site|=181268008|Entire liver|}');
  });

  test('a refinement never breaks a stated is-a; plain concepts still use the engine', async () => {
    const p = await factory.build(op, []);
    expect(await p.subsumesTest('40468003:{363698007=181268008}', '3738000')).toBe('subsumed-by');
    expect(await p.subsumesTest('3738000', '40468003')).toBe('subsumes');
  });

  test('the MRCM is applied: an attribute outside its domain is reported', async () => {
    const p = await factory.build(op, []);
    const r = await p.locate('367430006:{42752001=789750003}');
    expect(r.context).toBeNull();
    expect(r.message).toMatch(/does not allow the attribute 42752001 \|Due to\| on 367430006/);
  });

  test('ECL the engine does not evaluate itself is evaluated by main over the file', async () => {
    const p = await factory.build(op, []);
    const ids = async (ecl) => {
      const prep = await p.getPrepContext(true);
      await p.filter(prep, true, 'constraint', '=', ecl);
      const [set] = await p.executeFilters(prep);
      return set.bm.size;
    };
    // group cardinality [0..0]: clinical findings with no finding site at all
    const none = await ids('< 404684003 : [0..0] { 363698007 = * }');
    const some = await ids('< 404684003 : [1..*] { 363698007 = * }');
    const all = await ids('< 404684003');
    expect(none + some).toBe(all);
  });

  test('a concept filter naming a concept the edition lacks is a 400 invalid, not a 500', async () => {
    const p = await factory.build(op, []);
    for (const [prop, o, v] of [['concept', 'in', '41000147108'], ['code', 'in', '3738000,61231000210108'], ['concept', 'is-a', '584021000052104'], ['concept', 'descendent-of', '99999999']]) {
      const prep = await p.getPrepContext(true);
      const err = await p.filter(prep, true, prop, o, v).then(() => null, (e) => e);
      expect(err).toBeTruthy();
      expect(err.statusCode).toBe(400);
      expect(err.isSetForhandleAsOO).toBe(true);
      expect(err.asIssue()).toMatchObject({ severity: 'error', code: 'invalid' });
      expect(err.message).toBe(`The SNOMED CT Concept ${v.split(',').pop()} is not known`);
    }
  });

  test('mapped:<scheme> exists: concepts with (or without) an alternate identifier', async () => {
    const p = await factory.build(op, []);
    const count = async (scheme, v) => {
      const prep = await p.getPrepContext(true);
      await p.filter(prep, true, `mapped:${scheme}`, 'exists', v);
      const [set] = await p.executeFilters(prep);
      return set.bm.size;
    };
    const yes = await count('30051010000102', 'true');
    expect(yes).toBeGreaterThan(0);
    expect(yes + (await count('30051010000102', 'false'))).toBe(factory.store.conceptCount);
    // unknown scheme (no identifier property in the edition): exists true -> 0, exists false -> all concepts
    expect(await count('447562003', 'true')).toBe(0);
    expect(await count('447562003', 'false')).toBe(factory.store.conceptCount);
  });

  // tx.fhir.org, 2026-12: << LOINC#2160-0 read all the edition's alternate identifiers for each
  // request (the SNOMED CT LOINC extension: 1.6 s each, holding the event loop for 1-2 s)
  test('an alternate identifier in ECL (LOINC#code): its concepts read for it, not every identifier', async () => {
    const p = await factory.build(op, []);
    const codes = async (ecl) => {
      const prep = await p.getPrepContext(true);
      await p.filter(prep, true, 'constraint', '=', ecl);
      const [set] = await p.executeFilters(prep);
      const out = [];
      while (await p.filterMore(prep, set)) out.push((await p.filterConcept(prep, set)).code);
      return out.sort();
    };
    const all = jest.spyOn(factory.store, 'allAlternateIds');
    try {
      expect(await codes('LOINC#104597-0')).toEqual(['483081010000100']);
      expect(await codes('<< LOINC#14394-1')).toContain('63241010000109');
      expect(await codes('LOINC#104597-0 OR LOINC#14394-1')).toEqual(['483081010000100', '63241010000109']);
      const unknown = await (async () => {
        const prep = await p.getPrepContext(true);
        return p.filter(prep, true, 'constraint', '=', 'LOINC#99999-9').then(() => null, (e) => e);
      })();
      expect(unknown && unknown.message).toMatch(/No concept has the alternate identifier LOINC#99999-9/);
      expect(all).not.toHaveBeenCalled();
    } finally {
      all.mockRestore();
    }
  });

  test('concrete-domain SCG $lookup emits typed concrete refinement properties without crashing on NO_REFERENCE', async () => {
    const p = await factory.build(op, []);
    const lookupProps = async (expr) => {
      const r = await p.locate(expr);
      expect([expr, r.message || null]).toEqual([expr, null]);
      const params = [];
      await p.extendLookup(r.context, ['*'], params);
      return params.filter((x) => x.name === 'property');
    };
    const intProps = await lookupProps('763158003 : 1142139005 = #1');
    const countProp = intProps.find((x) => x.part.some((y) => y.name === 'code' && y.valueCode === '1142139005'));
    expect(countProp).toBeTruthy();
    expect(countProp.part.find((y) => y.name === 'value')).toEqual({ name: 'value', valueInteger: 1 });
    expect(countProp.part.find((y) => y.name === 'code-display').valueString).toMatch(/Count of base/i);

    const decProps = await lookupProps('763158003 : { 1142135004 = #2.5 }');
    const strengthProp = decProps.find((x) => x.part.some((y) => y.name === 'code' && y.valueCode === '1142135004'));
    expect(strengthProp).toBeTruthy();
    expect(strengthProp.part.find((y) => y.name === 'value')).toEqual({ name: 'value', valueDecimal: 2.5 });
  });

  test('ECL description moduleId / effectiveTime filters return 400 UNSUPPORTED_ECL instead of silent empty fallback', async () => {
    const p = await factory.build(op, []);
    for (const ecl of [
      '<< 404684003 {{ D moduleId = 900000000000207008 }}',
      '<< 404684003 {{ D effectiveTime >= "20200101" }}',
      '(< 404684003 : { [1..1] 363698007 = << 123037004 }) AND (<< 404684003 {{ D moduleId = 900000000000207008 }})',
    ]) {
      const prep = await p.getPrepContext(true);
      const err = await p.filter(prep, true, 'constraint', '=', ecl).then(() => null, (e) => e);
      expect(err).toBeTruthy();
      expect(err.statusCode).toBe(400);
      expect(err.msgId).toBe('UNSUPPORTED_ECL');
      expect(err.asIssue()).toMatchObject({ severity: 'error', code: 'invalid' });
    }
  });

  test('refset members keep effectiveTime, module and RF2 order; ECL member filters use them natively', async () => {
    const S = factory.store;
    // the decoded record rows, as the reader reads them
    const rows = [...S.relations.keys()].flatMap((rid) => S.refsetMemberRows(rid));
    const meta = { n: rows.length, t: rows.filter((r) => r.effective_time != null).length, m: rows.filter((r) => r.module_id != null).length };
    expect(meta.n).toBeGreaterThan(0);
    expect(meta.t).toBe(meta.n);
    expect(meta.m).toBe(meta.n);
    const p = await factory.build(op, []);
    const size = async (ecl) => {
      const prep = await p.getPrepContext(true);
      await p.filter(prep, true, 'constraint', '=', ecl);
      const [set] = await p.executeFilters(prep);
      return set.bm.size;
    };
    const all = await size('^ 900000000000526001');
    const after = await size('^ 900000000000526001 {{ M effectiveTime >= "20240101" }}');
    const before = await size('^ 900000000000526001 {{ M effectiveTime < "20240101" }}');
    expect(all).toBeGreaterThan(0);
    expect(after + before).toBeGreaterThanOrEqual(all);
    expect(after).toBeLessThanOrEqual(all);
    // the target column (record.target_id): a small value set reads only its rows (SQL), a wide one
    // every row; both as the decoded rows say
    const decoded = S.refsetMemberRows(S.idOf('900000000000526001'));
    const target = S.refsetDef(S.idOf('900000000000526001')).names.indexOf('targetComponentId');
    const t = JSON.parse(decoded[0].fields)[target];
    const want = new Set(decoded.filter((r) => JSON.parse(r.fields)[target] === t).map((r) => r.concept_id)).size;
    expect(await size(`^ 900000000000526001 {{ M targetComponentId = ${t} }}`)).toBe(want);
    expect(await size('^ 900000000000526001 {{ M targetComponentId = * }}')).toBe(new Set(decoded.filter((r) => S.idOf(JSON.parse(r.fields)[target]) != null).map((r) => r.concept_id)).size);
  });

  test('expressions: locate, display, MRCM, subsumption, stored normal forms', async () => {
    const p = await factory.build(op, []);
    const r = await p.locate('128241005:{363698007=181268008}');
    expect(await p.display(r.context)).toBe('128241005|Inflammatory disease of liver|:{363698007|Finding site|=181268008|Entire liver|}');
    expect(await p.subsumesTest('40468003:{363698007=181268008}', '3738000')).toBe('subsumed-by');
    const bad = await p.locate('367430006:{42752001=789750003}');
    expect(bad.message).toMatch(/does not allow the attribute 42752001 \|Due to\| on 367430006/);
    const nf = factory.store.db.prepare("SELECT count(*) AS n FROM ix_key WHERE name = 'normalForm'").get().n;
    expect(nf).toBeGreaterThan(100);
  });

  test('the normal form of a single concept written as an expression (triage B8): the id, and <<< if given', async () => {
    const p = await factory.build(op, []);
    for (const [code, normal] of [['64572001', '64572001'], ['64572001|Disease|', '64572001'], ['64572001 |Disease|', '64572001'],
      ['===64572001', '64572001'], ['=== 64572001 |Disease|', '64572001'], ['<<<64572001', '<<<64572001'], ['<<< 64572001 |Disease|', '<<<64572001'],
      ['128241005|Inflammatory disease of liver|:{363698007=181268008}', '128241005:{363698007=181268008}'],
      ['<<<128241005:{363698007=181268008}', '<<<128241005:{363698007=181268008}'],
      ['===128241005:{363698007=181268008}', '128241005:{363698007=181268008}']]) {
      const r = await p.locate(code);
      expect([code, r.message || null]).toEqual([code, null]);
      expect([code, await p.code(r.context)]).toEqual([code, normal]);
    }
  });

  test('an expression\'s refinement attributes are properties only when asked for, or nothing is (triage B9)', async () => {
    const p = await factory.build(op, []);
    const r = await p.locate('128241005:{363698007=181268008}');
    const props = async (asked) => {
      const params = [];
      await p.extendLookup(r.context, asked, params);
      // code=value: the focus concept's own finding site is one, the refinement's (181268008) another
      return params.filter(x => x.name === 'property').map(x => x.part.find(y => y.name === 'code').valueCode + '=' +
        ((x.part.find(y => y.name === 'value') || {}).valueCode || ''));
    };
    expect((await props(['normalForm'])).filter(p => p.startsWith('363698007'))).toEqual([]);
    expect(await props(['363698007'])).toContain('363698007=181268008');
    expect(await props([])).toContain('363698007=181268008');
    expect(await props(['*'])).toContain('363698007=181268008');
  });

  test('ancestorsOf agrees with subsumesTest for plain concept ids; expressions and other spellings get null', async () => {
    const p = await factory.build(op, []);
    const all = factory.store.db.prepare('SELECT code FROM concept ORDER BY id').pluck().all();
    const codes = [...new Set([...all.filter((c, i) => i % 40 === 0), '3738000', '40468003', '128241005', '138875005'])];
    let related = 0;
    for (const b of codes) {
      const anc = await p.ancestorsOf(b);
      expect(anc).toBeInstanceOf(Set);
      for (const a of codes) {
        if (a === b) continue;
        const s = (await p.subsumesTest(a, b)) === 'subsumes';
        if (s) related++;
        expect([a, b, anc.has(a)]).toEqual([a, b, s]);
      }
    }
    expect(related).toBeGreaterThan(20);
    expect((await p.ancestorsOf('40468003')).has('3738000')).toBe(true);
    expect(await p.ancestorsOf('40468003:{363698007=181268008}')).toBeNull();
    expect(await p.ancestorsOf('40468003|Viral hepatitis, type A|')).toBeNull();
    expect(await p.ancestorsOf(' 40468003')).toBeNull();
    expect(await p.ancestorsOf('999999999')).toBeNull();
  });

  test('SnomedV2Factory.close() removes the closed edition from LOADED', async () => {
    const newer = path.join(dir, 'newer.db');
    await importSnomedV2({ source: path.join(dir, 'Snapshot'), dest: newer, edition: '31000003106', version: '20260101',
      versionUri: 'http://snomed.info/xsct/31000003106/version/20260101', overwrite: true, log: () => {} });
    const f2 = new SnomedV2Factory(op.i18n, newer);
    await f2.load();
    try {
      expect(factory.laterVersionLoaded()).toBe(true);
    } finally {
      f2.close();
    }
    expect(factory.laterVersionLoaded()).toBe(false);
  });

  test('Compiler.eclIdsNode compiles (no evaluating), and the Evaluator evaluates it without retaining an Engine instance', () => {
    const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
    const { Evaluator } = require('../../tx/sqlite-v2/engine/evaluate');
    const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');
    const c = new Compiler({ store: factory.store });
    const ast = new ECLParser(new ECLLexer('<< 40468003').tokenize()).parse();
    const { refsetsNode } = c.eclIdsNode(ast, 'refsets');
    expect(refsetsNode.t).toBeDefined();
    expect(new Evaluator(factory.store).mat(refsetsNode).size).toBeGreaterThan(0);
    expect(factory.store._engine).toBeUndefined();
  });

  test('NativeExpressionServices.evalNodeAsync falls back to main ECL on NeedsMainEcl with opContext', async () => {
    const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');
    const p = await factory.build(op, []);
    const svc = p._native();
    // Reverse attribute (`R`) triggers NeedsMainEcl in the sqlite-v2 compiler
    const node = new ECLParser(new ECLLexer('*: R 363698007 = 181268008').tokenize()).parse();
    const res = await svc.evalNodeAsync(node);
    expect(res).toBeTruthy();
  });
});
