'use strict';

// SNOMED CT on sqlite-v2: $lookup properties and implicit value set urls as main reports them
// (cs-snomed.js after #331), and main's ECL over the file seeing active relationships only.
// Test edition: the RF2 in tx/data/snomed.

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
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-sct-lookup-'));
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


async function lookup(code, props) {
  const p = await factory.build(op, []);
  const r = await p.locate(code);
  const params = [];
  await p.extendLookup(r.context, props, params);
  const out = {};
  for (const x of params) {
    const c = x.part.find((pp) => pp.name === 'code').valueCode;
    const v = x.part.find((pp) => pp.name === 'value');
    (out[c] = out[c] || []).push(v.valueCode ?? v.valueString ?? v.valueBoolean ?? v.valueInteger ?? v.valueDecimal ?? v.valueDateTime);
  }
  return out;
}

describe('sqlite-v2 SNOMED CT $lookup and implicit value sets, as main', () => {
  test('moduleId by default; module asked for by name is answered as moduleId', async () => {
    const all = await lookup('40468003', []);
    expect(all.moduleId).toEqual(['900000000000207008']);
    expect(all.module).toBeUndefined();
    expect(all.semanticTag).toBeUndefined();
    expect(all.normalForm).toBeUndefined();
    expect(await lookup('40468003', ['module'])).toEqual({ moduleId: ['900000000000207008'] });
  });

  test('property=* adds sufficientlyDefined and semanticTag, not the normal forms', async () => {
    const all = await lookup('40468003', ['*']);
    expect(all.sufficientlyDefined).toEqual([true]);
    expect(all.semanticTag).toEqual(['disorder']);
    expect(all.normalForm).toBeUndefined();
  });

  test('the normal forms, by name', async () => {
    const nf = await lookup('40468003', ['normalForm', 'normalFormTerse']);
    expect(nf.normalFormTerse).toEqual(['64572001:{116676008=409774005,246075003=32452004,363698007=10200004,370135005=441862004}']);
    expect(nf.normalForm[0]).toMatch(/^64572001\|Disease\|:\{116676008\|Associated morphology\|=409774005\|/);
  });

  test('normalForm is still emitted when extendLookup receives txParams (LookupWorker signature)', async () => {
    const { TxParameters } = require('../../tx/params');
    const txParams = new TxParameters(op.i18n.languageDefinitions, op.i18n, true);
    const p = await factory.build(op, []);

    // Simple concept: txParams must not be mistaken for a noNormalForm flag
    const r = await p.locate('40468003');
    const params = [];
    await p.extendLookup(r.context, ['normalForm', 'normalFormTerse'], params, txParams);
    const codes = params.map((x) => x.part.find((pp) => pp.name === 'code').valueCode);
    expect(codes.filter((c) => c === 'normalForm')).toHaveLength(1);
    expect(codes.filter((c) => c === 'normalFormTerse')).toHaveLength(1);

    // Post-coordinated expression: single focus concept must emit normalForm once (expression's, not focus concept's)
    const exprRes = await p.locate('64572001:363698007=10200004');
    const exprParams = [];
    await p.extendLookup(exprRes.context, ['normalForm', 'normalFormTerse'], exprParams, txParams);
    const exprCodes = exprParams.map((x) => x.part.find((pp) => pp.name === 'code').valueCode);
    expect(exprCodes.filter((c) => c === 'normalForm')).toHaveLength(1);
    expect(exprCodes.filter((c) => c === 'normalFormTerse')).toHaveLength(1);
    const exprTerse = exprParams.find((x) => x.part.find((pp) => pp.name === 'code').valueCode === 'normalFormTerse')
      .part.find((pp) => pp.name === 'value').valueString;
    expect(exprTerse).toBe('64572001:{363698007=10200004}');
  });

  test('normal forms include defining attributes for primitive concepts absent from ix_key', async () => {
    const nf = await lookup('225372007', ['normalForm', 'normalFormTerse']);
    expect(nf.normalFormTerse).toEqual(['225372007:{260686004=129325002}']);
    expect(nf.normalForm).toEqual(['225372007|Total parenteral nutrition|:{260686004|Method|=129325002|Introduction - action|}']);
  });

  test('implicit value set urls: generic, edition (sct or the version\'s own base) and version forms', async () => {
    expect(factory.implicitValueSetForm('http://snomed.info/sct?fhir_vs=isa/16763008').form).toBe('generic');
    expect(factory.implicitValueSetForm('http://snomed.info/sct/31000003106?fhir_vs=isa/16763008').form).toBe('edition');
    expect(factory.implicitValueSetForm('http://snomed.info/xsct/31000003106?fhir_vs=isa/16763008').form).toBe('edition');
    expect(factory.implicitValueSetForm('http://snomed.info/sct/31000003106/version/20250909?fhir_vs').form).toBe('version');
    expect(factory.implicitValueSetForm('http://snomed.info/sct/900000000000207008?fhir_vs')).toBeNull();
    const vs = await factory.buildKnownValueSet('http://snomed.info/sct/31000003106?fhir_vs=isa/16763008', null);
    expect(vs.compose.include[0].version).toBe('http://snomed.info/xsct/31000003106/version/20250909');
    const generic = await factory.buildKnownValueSet('http://snomed.info/sct?fhir_vs=isa/16763008', null);
    expect(generic.compose.include[0].version).toBeUndefined();
  });

  test('?fhir_vs=refset includes language refsets and module dependency refset when present', async () => {
    const vs = await factory.buildKnownValueSet('http://snomed.info/sct?fhir_vs=refset', null);
    const codes = vs.compose.include[0].concept.map((c) => c.code);
    expect(codes).toEqual([...new Set(codes)].sort());
    // concept-member refset
    expect(codes).toContain('723264001');
    // language refsets (stored in record on items, not ix_set kind=7)
    expect(codes).toContain('900000000000509007');
    expect(codes).toContain('900000000000508004');
    // module dependency refset (900000000000534007): included whenever the concept exists and moduleDependencies is non-empty
    const origIdOf = factory.store.idOf.bind(factory.store);
    const sentinel = origIdOf('138875005'); // not itself a refset
    expect(codes).not.toContain('138875005');
    const spy = jest.spyOn(factory.store, 'idOf').mockImplementation((c) => (c === '900000000000534007' ? sentinel : origIdOf(c)));
    const savedMd = factory.store.moduleDependencies;
    try {
      expect(savedMd.length).toBeGreaterThan(0);
      const vsWithMd = await factory.buildKnownValueSet('http://snomed.info/sct?fhir_vs=refset', null);
      expect(vsWithMd.compose.include[0].concept.map((c) => c.code)).toContain('138875005');
      factory.store.moduleDependencies = [];
      const vsNoMd = await factory.buildKnownValueSet('http://snomed.info/sct?fhir_vs=refset', null);
      expect(vsNoMd.compose.include[0].concept.map((c) => c.code)).not.toContain('138875005');
    } finally {
      factory.store.moduleDependencies = savedMd;
      spy.mockRestore();
    }
  });

  test('$expand properties: property definitions with uris, and each code\'s properties in main\'s order', async () => {
    // the SNOMED CT provider declares its property definitions (expansion.property), each
    // attribute with its concept's uri
    const p = await factory.build(op, []);
    expect(p.propertyDefinitions()).toEqual(expect.arrayContaining([
      { code: 'parent', type: 'code', uri: 'http://snomed.info/sct/116680003' },
      { code: '363698007', type: 'code', uri: 'http://snomed.info/sct/363698007' }]));
    const r = await p.locate('51292008');
    const props = await p.properties(r.context, ['moduleId', 'sufficientlyDefined', '363698007']);
    expect(props.map((x) => x.code)).toEqual(['moduleId', 'sufficientlyDefined', '363698007', '363698007']);
    expect(props.filter((x) => x.code === '363698007').map((x) => x.valueCode)).toEqual(['10200004', '64033007']);
  });

  test('main\'s ECL over the file: refinements see the relationships', async () => {
    const { evaluateEcl, resolveMainEcl, mainEclResult } = require('../../tx/sqlite-v2/sct-main-ecl');
    const expr = '< 64572001 : 363698007 = << 10200004';
    const bm = await evaluateEcl(factory.store, expr, null);
    expect(bm.size).toBeGreaterThan(0);
    await resolveMainEcl(factory.store, expr);
    const kept = mainEclResult(factory.store, expr);
    expect(kept.order).toBeInstanceOf(Uint32Array);
    expect(kept.order.length).toBe(bm.size);
  });

  test('doesFilter accepts constraint = <bad ECL> so filter() reports 400 INVALID_ECL', async () => {
    const p = await factory.build(op, []);
    expect(await p.doesFilter('constraint', '=', '!!< << 64572001')).toBe(true);
    const prep = await p.getPrepContext(false);
    await expect(p.filter(prep, false, 'constraint', '=', '!!< << 64572001')).rejects.toMatchObject({
      statusCode: 400,
      msgId: 'INVALID_ECL',
    });
  });

  test('Evaluator._mat on a group node does not recurse via filterG', () => {
    const { Evaluator } = require('../../tx/sqlite-v2/engine/evaluate');
    const S = factory.store;
    const site = S.props.get('363698007').id;
    const ev = new Evaluator(S);
    const groupNode = {
      t: 'group',
      attrs: [{ pids: [site], values: { t: 'all' } }],
      min: 2,
      max: 3,
    };
    const origFilterG = ev.filterG.bind(ev);
    let groupFilterCalls = 0;
    ev.filterG = function* (n, cand) {
      if (n === groupNode) groupFilterCalls++;
      return yield* origFilterG(n, cand);
    };
    const res = ev.mat(groupNode);
    expect(groupFilterCalls).toBe(0);
    expect(res.has(S.idOf('51292008'))).toBe(true);
  });

  test('implicit ?fhir_vs=ecl/ returns null when empty and tolerates invalid % escapes', async () => {
    expect(await factory.buildKnownValueSet('http://snomed.info/sct?fhir_vs=ecl/', null)).toBeNull();
    expect(await factory.buildKnownValueSet('http://snomed.info/sct?fhir_vs=ecl/%20%20', null)).toBeNull();
    const vs = await factory.buildKnownValueSet('http://snomed.info/sct?fhir_vs=ecl/%ZZ', null);
    expect(vs).not.toBeNull();
    expect(vs.compose.include[0].filter[0].value).toBe('%ZZ');
  });

  test('NativeExpressionServices.exprRels preserves concrete refinements for ECL matching', () => {
    const E = require('../../tx/sct/expressions');
    const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');
    const { NativeExpressionServices } = require('../../tx/sqlite-v2/sct-native');
    const svc = new NativeExpressionServices(factory.store);
    const expr = new E.SnomedExpressionParser(svc.conceptList).parse('64572001 : 363698007 = #500');
    const astPass = new ECLParser(new ECLLexer('<< 64572001 : 363698007 >= #100').tokenize()).parse();
    const astFail = new ECLParser(new ECLLexer('<< 64572001 : 363698007 < #100').tokenize()).parse();
    expect(svc.exprSatisfies(expr, astPass)).toBe(true);
    expect(svc.exprSatisfies(expr, astFail)).toBe(false);
  });

  test('post-coordinated SCG membership against dotted ECL returns false/true cleanly without 500', async () => {
    const E = require('../../tx/sct/expressions');
    const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');
    const p = await factory.build(op, []);
    const member = async (ecl, code) => {
      const prep = await p.getPrepContext(true);
      await p.filter(prep, true, 'constraint', '=', ecl);
      const [set] = await p.executeFilters(prep);
      const loc = await p.filterLocate(prep, set, code);
      return loc != null && typeof loc === 'object';
    };

    // Complex SCG with refinements against single-hop and multi-hop dotted ECL -> false (no throw/500)
    expect(await member('(<< 40468003).363698007', '40468003:{363698007=181268008}')).toBe(false);
    expect(await member('(<< 404684003).363698007.272741003', '40468003:{363698007=181268008}')).toBe(false);
    // Compound ECL containing a dotted branch evaluates cleanly for a complex SCG
    expect(await member('((<< 40468003).363698007) OR (<< 404684003)', '40468003:{363698007=181268008}')).toBe(true);
    // Equivalent simple expression matching a dotted target -> true; non-target -> false
    expect(await member('(<< 40468003).363698007', '=== 10200004')).toBe(true);
    expect(await member('(<< 40468003).363698007', '=== 64572001')).toBe(false);

    // Direct exprSatisfies coverage for DottedExpressionConstraint and << (DottedExpressionConstraint)
    const svc = p._native();
    const parseExpr = (s) => new E.SnomedExpressionParser(svc.conceptList).parse(s);
    const parseEcl = (s) => new ECLParser(new ECLLexer(s).tokenize()).parse();
    const dottedAst = parseEcl('(<< 40468003).363698007');
    const belowDottedAst = parseEcl('<< ((<< 40468003).363698007)');
    expect(svc.exprSatisfies(parseExpr('40468003:{363698007=181268008}'), dottedAst)).toBe(false);
    expect(svc.exprSatisfies(parseExpr('10200004:{272741003=182353008}'), dottedAst)).toBe(false);
    expect(svc.exprSatisfies(parseExpr('10200004:{272741003=182353008}'), belowDottedAst)).toBe(true);
    expect(svc.exprSatisfies(parseExpr('181268008:{272741003=182353008}'), belowDottedAst)).toBe(true);
    expect(svc.exprSatisfies(parseExpr('=== 10200004'), dottedAst)).toBe(true);
    expect(svc.exprSatisfies(parseExpr('=== 64572001'), dottedAst)).toBe(false);
    expect(svc.exprSatisfies(parseExpr('<<< 10200004'), dottedAst)).toBe(false);
  });
});

describe('sqlite-v2 SNOMED CT designation rank', () => {
  test('the stored rank orders designations as acceptability does (files without it)', async () => {
    const { Designations } = require('../../tx/library/designations');
    const S = factory.store;
    expect(S.db.prepare('SELECT count(*) FROM item WHERE rank IS NOT NULL').pluck().get()).toBeGreaterThan(0);
    const ids = S.db.prepare('SELECT DISTINCT concept_id FROM item ORDER BY concept_id').pluck().all();
    const origDesig = S.designationRows.bind(S);
    const run = async (significant, stripRank = false) => {
      if (stripRank) {
        S.designationRows = (cids, stats, opts) => {
          const m = origDesig(cids, stats, { ...opts, withAcc: true });
          for (const list of m.values()) for (const d of list) d.rank = null;
          return m;
        };
      }
      try {
        const out = [];
        for (const id of ids) {
          const p = await factory.build(op, []);
          const r = await p.locate(S.db.prepare('SELECT code FROM concept WHERE id = ?').pluck().get(id));
          const d = new Designations(op.i18n.languageDefinitions);
          await p.designations(r.context, d, significant);
          out.push(d.designations.map((x) => [x.language && x.language.code, x.use && x.use.code, x.value]));
        }
        return out;
      } finally {
        S.designationRows = origDesig;
      }
    };
    for (const significant of [false, true]) {
      const ranked = await run(significant, false);
      expect(await run(significant, true)).toEqual(ranked);
    }
  });

  test('$lookup orders same-rank designations (FSN, Definition, Synonym) by ascending description SCTID', async () => {
    const { Designations } = require('../../tx/library/designations');
    const p = await factory.build(op, []);
    const { context } = await p.locate('40468003');
    // Simulate an RF2 import where sct2_Description rows (FSN/Synonym) have lower item.id than
    // sct2_TextDefinition rows (Definition) even when the Definition has a smaller SCTID.
    context.desigs = [
      { id: 100, sctid: '128451012', language: 'en', use: { code: '900000000000013009', display: 'Synonym' }, term: 'Pregnancy', active: true, preferred: true, rank: 0, acc: null },
      { id: 101, sctid: '4575583014', language: 'en', use: { code: '900000000000003001', display: 'Fully specified name' }, term: 'Pregnancy (finding)', active: true, preferred: true, rank: 2, acc: null },
      { id: 102, sctid: '3451242019', language: 'en', use: { code: '900000000000550004', display: 'Definition' }, term: 'Patient currently pregnant', active: true, preferred: true, rank: 2, acc: null },
      { id: 103, sctid: '4564841016', language: 'en', use: { code: '900000000000550004', display: 'Definition' }, term: 'Patient is currently pregnant.', active: false, preferred: false, rank: 2, acc: null },
    ];
    const d = new Designations(op.i18n.languageDefinitions);
    await p.designations(context, d, false);
    expect(d.designations.map((x) => [x.use && x.use.code, x.status, x.value])).toEqual([
      ['900000000000013009', 'active', 'Pregnancy'],
      ['900000000000550004', 'active', 'Patient currently pregnant'],
      ['900000000000550004', 'inactive', 'Patient is currently pregnant.'],
      ['900000000000003001', 'active', 'Pregnancy (finding)'],
    ]);
  });
});

describe('sqlite-v2 multiedition & wildcard ECL parity regressions', () => {
  test('_addReported emits typed literal for shape=both literal rows instead of valueCode', async () => {
    const p = await factory.build(op, []);
    const prop = { name: '1142139005', code: '1142139005', kind: 'property', shape: 'both', type: 'decimal', attribute: false };
    const linkParams = [];
    p._addReported(linkParams, prop, '1', undefined, false);
    expect(linkParams[0].part.find((x) => x.name === 'value')).toEqual({ name: 'value', valueCode: '1' });

    const litParams = [];
    p._addReported(litParams, prop, '1', undefined, true);
    expect(litParams[0].part.find((x) => x.name === 'value')).toEqual({ name: 'value', valueDecimal: 1 });
  });

  test('NativeExpressionServices.getDisplayName uses edition displayRefsets rather than hardcoding US English', () => {
    const { NativeExpressionServices } = require('../../tx/sqlite-v2/sct-native');
    const S = factory.store;
    const svc = new NativeExpressionServices(S);
    const id = S.idOf('40468003');
    const origRefsets = S.displayRefsets;
    const origDesig = S.designationRows.bind(S);
    try {
      // Simulate an edition whose display context is GB (900000000000508004) with no US preference
      const gbId = S.idOf('900000000000508004');
      const prefId = S.idOf('900000000000548007');
      S.displayRefsets = ['900000000000508004'];
      S.designationRows = () => new Map([[id, [
        { active: true, use: { code: '900000000000003001' }, term: 'Edition concept (disorder)', language: 'en', acc: null },
        { active: true, use: { code: '900000000000013009' }, term: 'Edition preferred term', language: 'en', acc: [[gbId, prefId]] }
      ]]]);
      expect(svc.getDisplayName(id)).toBe('Edition preferred term');
    } finally {
      S.displayRefsets = origRefsets;
      S.designationRows = origDesig;
    }
  });

  test('SAME AS implicit association map includes equivalence=equal for R3/R4 alongside relationship=equivalent', async () => {
    const S = factory.store;
    const entry = [...S.relations.entries()].find(([, rel]) =>
      S.db.prepare('SELECT 1 FROM record WHERE relation_id = ? AND active = 1 AND target_id IS NOT NULL AND EXISTS (SELECT 1 FROM concept WHERE id = record.subject_id) AND EXISTS (SELECT 1 FROM concept WHERE id = record.target_id) LIMIT 1').get(rel.id)
    );
    expect(entry).toBeTruthy();
    const [relConceptId, anyRel] = entry;
    const row = S.db.prepare('SELECT subject_id FROM record WHERE relation_id = ? AND active = 1 AND target_id IS NOT NULL AND EXISTS (SELECT 1 FROM concept WHERE id = record.subject_id) AND EXISTS (SELECT 1 FROM concept WHERE id = record.target_id) LIMIT 1').get(anyRel.id);
    expect(row).toBeTruthy();
    const srcCode = S.conceptRows([row.subject_id]).get(row.subject_id).code;
    const relCode = S.conceptRows([relConceptId]).get(relConceptId).code;
    const p = await factory.build(op, []);
    const cm = {
      vurl: `http://snomed.info/sct?fhir_cm=900000000000527005|${p.version()}`,
      jsonObj: { association: { relation: relCode, equivalence: 'equal', relationship: 'equivalent' } }
    };
    const tr = await p.getTranslations(cm, { system: 'http://snomed.info/sct', code: srcCode }, 'http://snomed.info/sct', false);
    expect(tr.length).toBeGreaterThan(0);
    expect(tr[0].relationship).toBe('equivalent');
    expect(tr[0].equivalence).toBe('equal');
  });

  test('Evaluator treats multi-property or large-values propIn as non-free so focus candidates are probed', () => {
    const { Evaluator } = require('../../tx/sqlite-v2/engine/evaluate');
    const ev = new Evaluator(factory.store);
    const small = { t: 'ids', ids: [1, 2] };
    expect(ev.isFree({ t: 'propIn', pids: [1], values: small })).toBe(true);
    expect(ev.isFree({ t: 'propIn', pids: [1, 2, 3], values: small })).toBe(false);
    expect(ev.isFree({ t: 'propIn', pids: [1], values: { t: 'all' } })).toBe(false);
    expect(ev.isFree({ t: 'propIn', pids: [1], values: { t: 'set', kind: 4, pid: 0, value: 1 } })).toBe(false);
  });
});
