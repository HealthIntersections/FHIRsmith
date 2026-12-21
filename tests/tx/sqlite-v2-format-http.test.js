'use strict';

// End-to-end HTTP tests for sqlite-v2 format features through the real TX endpoints:
// 1. meta expansionLimits.maxCodes ($expand capping & VALUESET_EXPANSION_CODESYSTEM_LIMITED)
// 2. nesting: a tree nests, a polyhierarchy is flat (ix.ix_set.hierarchyIsTree)
// 3. meta version.match (exact vs prefix check-system-version)
// 4. order.literals / order.expansion `stored` (literal.seq, ix_order rank/walk)
// 5. property.alias_literals (alternate codes as first-class codes)
// 6. meta implicitMaps.used, forwardOnly, translationDisplayIsSourceDisplay, and fhir_type `date`

const fs = require('fs');
const path = require('path');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { writeOrderArray } = require('../../tx/importers/sqlite-v2/indexes');
const Database = require('../../library/sql/better-sqlite3');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { OperationContext } = require('../../tx/operation-context');
const { tmpDir, registerFactory, postTx } = require('../helpers/sqlite-v2-test-helpers');

let app, tx, dir;
const factories = [];

async function loadAndRegister(uri, file, version) {
  const f = await loadSqliteV2Factory(tx.i18n, file);
  factories.push(f);
  registerFactory(tx, uri, f, { version });
  return f;
}

const post = (op, parameter) => postTx(app, tx, op, parameter);

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-format-http-');
  app = await getTestApp();
  tx = getTxModule();
}, 60000);

afterAll(async () => {
  for (const f of factories) f.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// 1. meta expansionLimits.maxCodes
// ---------------------------------------------------------------------------
describe('meta expansionLimits.maxCodes', () => {
  const URI = 'http://example.org/capped';
  const CAP = 3;
  const CODES = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];
  let factory;

  beforeAll(async () => {
    const file = path.join(dir, 'capped.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: URI, version: '1', name: 'Capped' });
    for (const c of CODES) b.concept(c, { display: `display ${c}` });
    b.reading({ meta: { expansionLimits: { maxCodes: CAP } } });
    b.finish();
    factory = await loadAndRegister(URI, file, '1');
  });

  async function expand(extra = {}) {
    const parameter = [{ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI }] } } }];
    for (const [name, v] of Object.entries(extra)) parameter.push({ name, valueInteger: v });
    const res = await post('ValueSet/$expand', parameter);
    expect(res.status).toBe(200);
    const issues = (res.body.contained || []).filter((r) => r.resourceType === 'OperationOutcome').flatMap((o) => o.issue)
      .map((i) => (i.extension || []).find((e) => e.url.endsWith('operationoutcome-message-id')).valueString);
    return { codes: (res.body.expansion.contains || []).map((c) => c.code), total: res.body.expansion.total, issues };
  }

  test('the provider reports the cap and leaves the compose to expand.js', async () => {
    const p = await factory.build(new OperationContext('en', tx.i18n), []);
    expect(p.expandLimitation()).toBe(CAP);
    expect(p.handlesSelecting()).toBe(false);
  });

  test('the whole system: the first codes up to the cap, the total all of them, and the issue that says why', async () => {
    const r = await expand();
    expect(r.codes).toEqual(CODES.slice(0, CAP));
    expect(r.total).toBe(CODES.length);
    expect(r.issues).toEqual(['VALUESET_EXPANSION_CODESYSTEM_LIMITED']);
  });

  test('a page within the cap: its codes and no issue; a page across the cap stops at it, with the issue', async () => {
    const within = await expand({ count: 2 });
    expect(within.codes).toEqual(CODES.slice(0, 2));
    expect(within.total).toBe(CODES.length);
    expect(within.issues).toEqual([]);
    const across = await expand({ offset: 2, count: 3 });
    expect(across.codes).toEqual(CODES.slice(2, CAP));
    expect(across.issues).toEqual(['VALUESET_EXPANSION_CODESYSTEM_LIMITED']);
  });
});

// ---------------------------------------------------------------------------
// 2. nesting by the hierarchy
// ---------------------------------------------------------------------------
describe('nesting: a tree nests, a polyhierarchy is flat', () => {
  const NESTS = 'http://example.org/nests';
  const POLY = 'http://example.org/poly';
  const map = {};

  // root > A > C, root > B; with poly, C is also under B
  function buildTreeFile(file, uri, { poly } = {}) {
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri, version: '1', name: 'Tree', hierarchyMeaning: 'is-a' });
    const isa = b.property({ code: 'parent', shape: 'link', subsumption: true });
    const c = {};
    for (const code of ['root', 'A', 'B', 'C']) c[code] = b.concept(code, { display: `display ${code}` });
    b.link(c.A, isa, c.root);
    b.link(c.B, isa, c.root);
    b.link(c.C, isa, c.A);
    if (poly) b.link(c.C, isa, c.B);
    b.reading({ meta: { expansionLimits: { maxCodes: 100 } } });
    b.finish();
    const db = new Database(file, { readonly: true });
    const tree = db.prepare("SELECT value FROM meta WHERE key = 'ix.ix_set.hierarchyIsTree'").pluck().get();
    db.close();
    return tree;
  }

  let recorded;
  beforeAll(async () => {
    recorded = [
      buildTreeFile(path.join(dir, 'nests.db'), NESTS),
      buildTreeFile(path.join(dir, 'poly.db'), POLY, { poly: true }),
    ];
    map[NESTS] = await loadAndRegister(NESTS, path.join(dir, 'nests.db'), '1');
    map[POLY] = await loadAndRegister(POLY, path.join(dir, 'poly.db'), '1');
  });

  test('the import records whether the hierarchy is a tree', () => {
    expect(recorded).toEqual(['true', 'false']);
  });

  async function expand(uri, excludeNested) {
    const parameter = [{ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: uri }] } } }];
    if (excludeNested !== undefined) parameter.push({ name: 'excludeNested', valueBoolean: excludeNested });
    const res = await post('ValueSet/$expand', parameter);
    expect(res.status).toBe(200);
    const tree = (list) => (list || []).map((c) => (c.contains ? [c.code, tree(c.contains)] : c.code));
    return tree(res.body.expansion.contains);
  }

  test('the provider: hasParents() only for a tree', async () => {
    const op = new OperationContext('en', tx.i18n);
    expect((await map[NESTS].build(op, [])).hasParents()).toBe(true);
    expect((await map[POLY].build(op, [])).hasParents()).toBe(false);
  });

  test('a whole-system expansion of a tree nests (flat with excludeNested); a polyhierarchy is flat', async () => {
    expect(await expand(NESTS)).toEqual([['root', [['A', ['C']], 'B']]]);
    expect(await expand(NESTS, true)).toEqual(['root', 'A', 'C', 'B']);
    expect(await expand(POLY)).toEqual(['root', 'A', 'C', 'B']);
    expect(await expand(POLY, false)).toEqual(['root', 'A', 'C', 'B']);
  });
});

// ---------------------------------------------------------------------------
// 3. meta version.match (check-system-version)
// ---------------------------------------------------------------------------
describe('meta version.match', () => {
  const FILES = {
    'http://example.org/v-none': {},
    'http://example.org/v-prefix': { version: { match: 'prefix' } },
    'http://example.org/v-resource': { resource: { resourceType: 'CodeSystem', versionAlgorithmString: 'semver' } },
  };

  beforeAll(async () => {
    let k = 0;
    for (const [uri, o] of Object.entries(FILES)) {
      const file = path.join(dir, `ver-${++k}.db`);
      const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
      b.codeSystem({ uri, version: '1.2.3', name: 'V', ...(o.resource ? { resource: o.resource } : {}) });
      b.concept('A', { display: 'a' });
      if (o.version) b.reading({ meta: { version: o.version } });
      b.finish();
      await loadAndRegister(uri, file, '1.2.3');
    }
  });

  async function status(uri, criteria) {
    const res = await post('ValueSet/$expand', [
      { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: uri }] } } },
      { name: 'check-system-version', valueCanonical: `${uri}|${criteria}` },
    ]);
    return res.status;
  }

  test('no versionAlgorithm in the file or its resource: only the exact version matches', async () => {
    const u = 'http://example.org/v-none';
    expect(await status(u, '1.2.3')).toBe(200);
    expect(await status(u, '1.2')).toBe(400);
    expect(await status(u, '1.2.x')).toBe(400);
  });

  test('versionAlgorithm semver in the stored resource, no meta version: only the exact version matches', async () => {
    const u = 'http://example.org/v-resource';
    expect(await status(u, '1.2.3')).toBe(200);
    expect(await status(u, '1.2.x')).toBe(400);
    expect(await status(u, '1.3.x')).toBe(400);
  });

  test('meta version.match prefix: a start of the version matches', async () => {
    const u = 'http://example.org/v-prefix';
    expect(await status(u, '1.2.3')).toBe(200);
    expect(await status(u, '1.2')).toBe(200);
    expect(await status(u, '1.3')).toBe(400);
  });
});

// ---------------------------------------------------------------------------
// 4. order.literals / order.expansion `stored`
// ---------------------------------------------------------------------------
describe('stored source orders', () => {
  const PACKAGES = 'http://example.org/packages';
  const PLAIN = 'http://example.org/packages-plain';
  const VOCAB = 'http://example.org/vocabulary';
  const TREE = 'http://example.org/tree';
  const TREE_ALL = 'http://example.org/tree-all';
  const UPC = ['0300000000502', '0300000000106', '0300000000403', '0300000000205'];
  const ROWS = [
    ['3003181', 'Measurement', 'S', 3],
    ['3000483', 'Measurement', 'S', 1],
    ['4043089', 'Measurement', 'S', 5],
    ['3000001', 'Measurement', null, 2],
    ['2000002', 'Condition', 'S', 4],
    ['4000004', 'Measurement', 'S', 0],
  ];
  const TREE_LINKS = [['B', 'R'], ['A', 'R'], ['C', 'A']];
  let packagesFactory;

  function buildPackages(file, uri, stored) {
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri, version: '20260101', name: 'Packages' });
    const upc = b.property({ code: 'upc', shape: 'literal', fhirType: 'string', lookupRank: 1 });
    const nui = b.property({ code: 'nui', shape: 'literal', fhirType: 'string', lookupRank: 2 });
    const c = b.concept('1111-222', { display: 'Product 1111-222' });
    b.item(c, { language: 'en', text: 'Product 1111-222', preferred: true });
    UPC.forEach((v, seq) => b.literal(c, upc, v, { seq }));
    b.literal(c, upc, UPC[0], { group: 1, seq: 4 });
    b.literal(c, nui, 'N2', { seq: 0 });
    b.literal(c, nui, 'N1', { seq: 1 });
    b.reading({ meta: stored ? { order: { literals: ['property-id', 'stored', 'value'] } } : {} });
    b.finish();
  }

  function buildVocabulary(file) {
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: VOCAB, version: '20240101', name: 'Vocabulary' });
    const domain = b.property({ code: 'domain-id', shape: 'literal', fhirType: 'code' });
    const standard = b.property({ code: 'standard-concept', shape: 'literal', fhirType: 'code' });
    for (const [code, d, s] of ROWS) {
      const c = b.concept(code, { display: `Concept ${code}` });
      b.item(c, { language: 'en', text: `Concept ${code}`, preferred: true });
      b.literal(c, domain, d);
      if (s) b.literal(c, standard, s);
    }
    b.setMeta('derived-by-importer', [{ table: 'ix_order', name: 'rank' }, { table: 'ix_order', name: 'ids' }]);
    b.deriveFacts((db, n) => {
      const idOf = new Map(db.prepare('SELECT code, id FROM main.concept').raw().all());
      const byRow = ROWS.slice().sort((x, y) => x[3] - y[3]).map((r) => idOf.get(r[0]));
      const rank = new Uint32Array(n + 1), ids = new Uint32Array(n + 1);
      byRow.forEach((id, k) => { rank[id] = k; ids[k] = id; });
      db.exec('CREATE TABLE IF NOT EXISTS ix_order (name TEXT, block INTEGER, data BLOB, PRIMARY KEY (name, block)) WITHOUT ROWID');
      writeOrderArray(db, 'rank', rank);
      writeOrderArray(db, 'ids', ids);
    });
    b.reading({
      meta: { order: { expansion: ['stored'] } },
      filters: [{ code: 'domain', operators: ['='], reads: 'domain-id', whereLiteral: { 'standard-concept': 'S' }, valueCase: 'exact' }],
    });
    b.finish();
  }

  function buildTree(file, uri, compatibility) {
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri, version: '1', name: 'Tree', hierarchyMeaning: 'is-a' });
    const isa = b.property({ code: 'parent', shape: 'link', subsumption: true });
    const c = {};
    for (const code of ['A', 'B', 'C', 'R', 'X']) {
      c[code] = b.concept(code, { active: code !== 'X', display: `Concept ${code}` });
      b.item(c[code], { language: 'en', text: `Concept ${code}`, preferred: true });
    }
    TREE_LINKS.forEach(([child, parent], seq) => b.link(c[child], isa, c[parent], { seq }));
    b.setMeta('derived-by-importer', [{ table: 'ix_order', name: 'rank' }, { table: 'ix_order', name: 'ids' }, { table: 'ix_order', name: 'walk' }]);
    b.deriveFacts((db, n) => {
      const idOf = new Map(db.prepare('SELECT code, id FROM main.concept').raw().all());
      const rank = new Uint32Array(n + 1), ids = new Uint32Array(n + 1);
      ['A', 'B', 'C', 'R', 'X'].forEach((code, k) => { rank[idOf.get(code)] = k; ids[k] = idOf.get(code); });
      const walk = Uint32Array.from(['R', 'B', 'A', 'C', 'X'].map((code) => idOf.get(code)));
      walk.reached = 4;
      db.exec('CREATE TABLE IF NOT EXISTS ix_order (name TEXT, block INTEGER, data BLOB, PRIMARY KEY (name, block)) WITHOUT ROWID');
      writeOrderArray(db, 'rank', rank);
      writeOrderArray(db, 'ids', ids);
      writeOrderArray(db, 'walk', walk);
    });
    b.reading({ meta: { order: { expansion: ['stored'] }, compatibility: { ...compatibility } } });
    b.finish();
  }

  beforeAll(async () => {
    buildPackages(path.join(dir, 'packages.db'), PACKAGES, true);
    buildPackages(path.join(dir, 'plain.db'), PLAIN, false);
    buildVocabulary(path.join(dir, 'vocab.db'));
    buildTree(path.join(dir, 'tree.db'), TREE, { wholeSystemIncludeActiveOnly: true });
    buildTree(path.join(dir, 'tree-all.db'), TREE_ALL, {});
    packagesFactory = await loadAndRegister(PACKAGES, path.join(dir, 'packages.db'), '20260101');
    await loadAndRegister(PLAIN, path.join(dir, 'plain.db'), '20260101');
    await loadAndRegister(VOCAB, path.join(dir, 'vocab.db'), '20240101');
    await loadAndRegister(TREE, path.join(dir, 'tree.db'), '1');
    await loadAndRegister(TREE_ALL, path.join(dir, 'tree-all.db'), '1');
  });

  async function lookupValues(system, code, property) {
    const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: system }, { name: 'code', valueCode: code },
      { name: 'property', valueCode: '*' }]);
    expect(res.status).toBe(200);
    return res.body.parameter.filter((p) => p.name === 'property' && p.part[0].valueCode === property)
      .map((p) => p.part[1].valueString ?? p.part[1].valueCode);
  }

  async function expand(filter) {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: VOCAB, filter: [filter] }] } };
    const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }]);
    expect(res.status).toBe(200);
    return (res.body.expansion.contains || []).map((c) => c.code);
  }

  async function expandWhole(system, { count, offset } = {}) {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system }] } };
    const parameter = [{ name: 'valueSet', resource: vs }];
    if (count != null) parameter.push({ name: 'count', valueInteger: count });
    if (offset != null) parameter.push({ name: 'offset', valueInteger: offset });
    const res = await post('ValueSet/$expand', parameter);
    expect(res.status).toBe(200);
    return (res.body.expansion.contains || []).map((c) => c.code);
  }

  test('the builder writes literal.seq', () => {
    const rows = packagesFactory.store.db.prepare(`SELECT value, group_id, seq FROM main.literal l JOIN main.property p ON p.id = l.property_id
      WHERE p.code = 'upc' ORDER BY seq`).raw().all();
    expect(rows).toEqual([...UPC.map((v, seq) => [v, 0, seq]), [UPC[0], 1, 4]]);
  });

  test('order.literals stored: $lookup lists a property\'s values in literal.seq order, a repeated value again', async () => {
    expect(await lookupValues(PACKAGES, '1111-222', 'upc')).toEqual([...UPC, UPC[0]]);
    expect(await lookupValues(PACKAGES, '1111-222', 'nui')).toEqual(['N2', 'N1']);
  });

  test('without the word: by group, then value (the default), the same seq stored', async () => {
    expect(await lookupValues(PLAIN, '1111-222', 'upc')).toEqual([...UPC.slice().sort(), UPC[0]]);
    expect(await lookupValues(PLAIN, '1111-222', 'nui')).toEqual(['N1', 'N2']);
  });

  test('order.expansion stored: a where_literal filter lists its selection in ix_order rank order', async () => {
    expect(await expand({ property: 'domain', op: '=', value: 'Measurement' })).toEqual(['4000004', '3000483', '3003181', '4043089']);
    expect(await expand({ property: 'domain', op: '=', value: 'Condition' })).toEqual(['2000002']);
  });

  test('order.expansion stored: an include of the whole system walks the stored walk, paged or not', async () => {
    // the concept the walk doesn't reach (X, inactive) is listed last; not with
    // wholeSystemIncludeActiveOnly (TREE)
    expect(await expandWhole(TREE_ALL)).toEqual(['R', 'B', 'A', 'C', 'X']);
    expect(await expandWhole(TREE_ALL, { count: 2, offset: 3 })).toEqual(['C', 'X']);
    expect(await expandWhole(TREE)).toEqual(['R', 'B', 'A', 'C']);
    for (const system of [TREE_ALL, TREE]) {
      expect(await expandWhole(system, { count: 2, offset: 0 })).toEqual(['R', 'B']);
      expect(await expandWhole(system, { count: 2, offset: 1 })).toEqual(['B', 'A']);
    }
  });
});

// ---------------------------------------------------------------------------
// 5. property.alias_literals (alternate codes as codes in their own right)
// ---------------------------------------------------------------------------
describe('property.alias_literals', () => {
  const URI = 'http://example.org/alias-packages';
  let factory;

  beforeAll(async () => {
    const file = path.join(dir, 'alias-packages.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: URI, version: '20260101', name: 'AliasPackages' });
    const codeType = b.property({ code: 'code-type', shape: 'literal', fhirType: 'string', lookupRank: 1 });
    const synonym = b.property({ code: 'synonym', shape: 'literal', fhirType: 'string', lookupRank: 2 });
    const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'string', lookup: 'never', expansion: 'never' });
    const active = b.property({ code: 'active', shape: 'literal', fhirType: 'string', lookupRank: 6 });
    const category = b.property({ code: 'category', shape: 'literal', fhirType: 'string', lookupRank: 11 });
    const code11 = b.property({ code: 'code11', shape: 'identifier', lookup: 'never', expansion: 'never',
      aliasLiterals: { 'code-type': '11-digit', synonym: '{code}' } });
    const rows = [
      ['1111-222', 'product', 'product', null, true, 'A'],
      ['1111-222-33', 'package', '10-digit', '01111022233', true, 'A'],
      ['1111-222-44', 'package', '10-digit', '01111022244', false, 'A'],
      ['5555-666', 'product', 'product', null, true, 'B'],
      ['5555-666-77', 'package', '10-digit', '05555066677', true, 'B'],
    ];
    for (const [code, k, type, c11, act, cat] of rows) {
      const c = b.concept(code, { display: `${k} ${code}` });
      b.item(c, { language: 'en', text: `${k} ${code}`, preferred: true });
      b.literal(c, kind, k);
      b.literal(c, codeType, type);
      b.literal(c, active, act ? 'true' : 'false');
      b.literal(c, category, cat);
      if (c11) {
        b.literal(c, synonym, c11);
        b.identifier(code11, c11, c, { resolves: 2 });
      }
    }
    b.reading({
      meta: { conceptStatus: [{ property: 'active', values: { false: ['inactive'] } }], version: { match: 'prefix' } },
      filters: [
        { code: 'inactive', operators: ['='], reads: 'inactive', allowedValues: ['true', 'false'] },
        { code: 'kind', operators: ['='], reads: 'kind', allowedValues: ['product', 'package'], valueCase: 'exact' },
        { code: 'category', operators: ['=', 'in'], reads: 'category', valueCase: 'exact' },
        { code: 'code-type', operators: ['='], reads: 'code-type', allowedValues: ['10-digit', '11-digit', 'product'], valueCase: 'exact' },
      ],
    });
    b.finish();
    factory = await loadAndRegister(URI, file, '20260101');
  });

  const vs = (include) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI, ...include }] } });
  const f = (property, op, value) => ({ property, op, value });

  async function expand(include, extras = []) {
    const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(include) }, ...extras]);
    expect(res.status).toBe(200);
    return (res.body.expansion.contains || []).map((c) => c.code);
  }

  async function expandRaw(include, extras = []) {
    const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs(include) }, ...extras]);
    expect(res.status).toBe(200);
    return res.body.expansion;
  }

  async function lookup(code) {
    const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: code }]);
    expect(res.status).toBe(200);
    return {
      display: res.body.parameter.find((p) => p.name === 'display').valueString,
      props: res.body.parameter.filter((p) => p.name === 'property' && p.part[0].valueCode !== 'inactive').map((p) => [p.part[0].valueCode, p.part[1].valueString ?? p.part[1].valueCode]),
    };
  }

  async function validate(code, include) {
    const parameter = [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: code }];
    if (include) parameter.push({ name: 'valueSet', resource: vs(include) });
    const res = await post(include ? 'ValueSet/$validate-code' : 'CodeSystem/$validate-code', parameter);
    expect(res.status).toBe(200);
    const p = (n) => (res.body.parameter.find((x) => x.name === n) || {});
    return { result: p('result').valueBoolean, code: p('code').valueCode, display: p('display').valueString };
  }

  test('the file loads: alias_literals is read, not refused', () => {
    expect(factory.store.aliasSchemes.map((d) => [d.code, d.aliasLiterals])).toEqual([['code11', { 'code-type': '11-digit', synonym: '{code}' }]]);
  });

  test('$lookup of an 11-digit form: the code as written, the template values in place of the stored ones', async () => {
    const r = await lookup('01111022233');
    expect(r.display).toBe('package 1111-222-33');
    expect(r.props).toEqual([['code-type', '11-digit'], ['synonym', '1111-222-33'], ['active', 'true'], ['category', 'A']]);
    const own = await lookup('1111-222-33');
    expect(own.props).toEqual([['code-type', '10-digit'], ['synonym', '01111022233'], ['active', 'true'], ['category', 'A']]);
  });

  test('$validate-code against the system: the 11-digit form is a code, answered as written', async () => {
    expect(await validate('05555066677')).toEqual({ result: true, code: '05555066677', display: 'package 5555-666-77' });
    expect((await validate('05555066678')).result).toBe(false);
  });

  test('code-type = 11-digit lists the 11-digit forms, in their concepts\' order; other filters cut them by their concept', async () => {
    expect(await expand({ filter: [f('code-type', '=', '11-digit')] })).toEqual(['01111022233', '05555066677', '01111022244']);
    expect(await expand({ filter: [f('code-type', '=', '11-digit'), f('inactive', '=', 'false')] })).toEqual(['01111022233', '05555066677']);
    expect(await expand({ filter: [f('code-type', '=', '11-digit'), f('category', '=', 'B')] })).toEqual(['05555066677']);
    expect(await expand({ filter: [f('code-type', '=', '10-digit')] })).toEqual(['1111-222-33', '5555-666-77', '1111-222-44']);
    expect(await expand({ filter: [f('kind', '=', 'package'), f('inactive', '=', 'false')] })).toEqual(['1111-222-33', '5555-666-77']);
  });

  test('membership of an 11-digit form: the template decides code-type, its concept the rest', async () => {
    expect((await validate('01111022233', { filter: [f('code-type', '=', '11-digit')] })).result).toBe(true);
    expect((await validate('01111022233', { filter: [f('code-type', '=', '10-digit')] })).result).toBe(false);
    expect((await validate('01111022233', { filter: [f('kind', '=', 'package')] })).result).toBe(true);
    expect((await validate('01111022244', { filter: [f('code-type', '=', '11-digit'), f('inactive', '=', 'false')] })).result).toBe(false);
    expect((await validate('1111-222-33', { filter: [f('code-type', '=', '11-digit')] })).result).toBe(false);
  });

  test('an include that lists an 11-digit form expands it as written', async () => {
    expect(await expand({ concept: [{ code: '05555066677' }, { code: '1111-222' }] })).toEqual(['05555066677', '1111-222']);
    expect((await validate('05555066677', { concept: [{ code: '05555066677' }] })).result).toBe(true);
  });

  test('whole code system $expand (#485): count=0, paged, and full walk list all products and 10-digit packages', async () => {
    const counted = await expandRaw({}, [{ name: 'count', valueInteger: 0 }]);
    expect(counted.total).toBe(5);
    expect(counted.contains).toBeUndefined();

    const page = await expandRaw({}, [{ name: 'count', valueInteger: 2 }]);
    expect(page.total).toBe(5);
    expect(page.contains.length).toBe(2);

    const offsetPage = await expandRaw({}, [{ name: 'offset', valueInteger: 2 }, { name: 'count', valueInteger: 2 }]);
    expect(offsetPage.total).toBe(5);
    expect(offsetPage.contains.length).toBe(2);

    const full = await expandRaw({});
    expect(full.total).toBe(5);
    expect(full.contains.map((c) => c.code).sort()).toEqual(['1111-222', '1111-222-33', '1111-222-44', '5555-666', '5555-666-77']);
  });

  test('combined category + code-type = 11-digit in either order (#484): expand, count=0, paging, and validate-code', async () => {
    const catFirst = [f('category', '=', 'A'), f('code-type', '=', '11-digit')];
    const typeFirst = [f('code-type', '=', '11-digit'), f('category', '=', 'A')];
    for (const filter of [catFirst, typeFirst]) {
      const exp = await expandRaw({ filter });
      expect(exp.total).toBe(2);
      expect(exp.contains.map((c) => c.code)).toEqual(['01111022233', '01111022244']);
      const counted = await expandRaw({ filter }, [{ name: 'count', valueInteger: 0 }]);
      expect(counted.total).toBe(2);
      const page = await expandRaw({ filter }, [{ name: 'count', valueInteger: 1 }]);
      expect(page.total).toBe(2);
      expect(page.contains.map((c) => c.code)).toEqual(['01111022233']);
      expect((await validate('01111022233', { filter })).result).toBe(true);
      expect((await validate('1111-222-33', { filter })).result).toBe(false);
    }
    const both = [f('code-type', '=', '10-digit'), f('code-type', '=', '11-digit')];
    const empty = await expandRaw({ filter: both });
    expect(empty.total).toBe(0);
    expect(empty.contains).toBeUndefined();
    expect((await validate('01111022233', { filter: both })).result).toBe(false);
    expect((await validate('1111-222-33', { filter: both })).result).toBe(false);
  });

  test('$expand with property=* on code-type = 11-digit reports template code-type and synonym', async () => {
    const exp = await expandRaw({ filter: [f('category', '=', 'B'), f('code-type', '=', '11-digit')] }, [{ name: 'property', valueCode: '*' }]);
    expect(exp.contains.length).toBe(1);
    const props = new Map(exp.contains[0].property.map((p) => [p.code, p.valueString ?? p.valueCode]));
    expect(props.get('code-type')).toBe('11-digit');
    expect(props.get('synonym')).toBe('5555-666-77');
    expect(props.get('category')).toBe('B');
  });
});

// ---------------------------------------------------------------------------
// 6. meta implicitMaps.used, forwardOnly, and fhir_type date
// ---------------------------------------------------------------------------
describe('meta implicitMaps.used and fhir_type date', () => {
  const URI = 'http://example.org/vocabularies';
  const TARGET = 'http://example.org/target-system';
  const BASE = URI + '/ConceptMap/';
  let factory, plainFile;

  function buildVocab(file, used) {
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: URI, version: '20240101', name: 'Vocabularies' });
    const c100 = b.concept('100', { display: 'Thing one' });
    b.literal(c100, b.property({ code: 'valid-start-date', shape: 'literal', fhirType: 'date' }), '1970-01-01');
    b.concept('200', { display: 'Thing two' });
    b.reading({
      meta: {
        implicitMaps: { base: BASE, maps: [[TARGET, '777']], ...(used ? { used: 'to-' } : {}), forwardOnly: true },
        compatibility: { translationDisplayIsSourceDisplay: true },
      },
      newProperties: [{ code: 'source-concept-code', shape: 'mapping', fhirType: 'Coding' }],
    });
    b.mapping(c100, { property: b.propertyId('source-concept-code'), system: TARGET, code: 'T1', display: 'Target one', relationship: 'equivalent' });
    b.finish();
  }

  beforeAll(async () => {
    const file = path.join(dir, 'implicit-used.db');
    plainFile = path.join(dir, 'implicit-plain.db');
    buildVocab(file, true);
    buildVocab(plainFile, false);
    factory = await loadAndRegister(URI, file, '20240101');
  });

  async function translate(system, code, target) {
    const res = await post('ConceptMap/$translate', [
      { name: 'system', valueUri: system }, { name: 'sourceCode', valueCode: code }, { name: 'targetSystem', valueUri: target }]);
    expect(res.status).toBe(200);
    const ps = res.body.parameter || [];
    return {
      result: (ps.find((p) => p.name === 'result') || {}).valueBoolean,
      usedSystem: ps.filter((p) => p.name === 'used-system').map((p) => p.valueUri),
      usedMap: ps.filter((p) => p.name === 'used-conceptmap').map((p) => p.valueUri),
      matches: ps.filter((p) => p.name === 'match').map((m) => m.part.find((x) => x.name === 'concept').valueCoding),
    };
  }

  test('the file loads: implicitMaps.used is read, not refused', () => {
    expect(factory.store.implicitMapsSpec.used).toBe('to-');
  });

  test('a translation reports the map as {base}{used}{key}|{version}, the target with the source concept\'s display', async () => {
    const r = await translate(URI, '100', TARGET);
    expect(r.result).toBe(true);
    expect(r.usedMap).toEqual([BASE + 'to-777|20240101']);
    expect(r.matches).toEqual([{ system: TARGET, code: 'T1', display: 'Thing one' }]);
  });

  test('the map is offered whether or not it translates the code: a code without a row, and the reverse direction', async () => {
    const none = await translate(URI, '200', TARGET);
    expect(none.result).toBe(false);
    expect(none.usedSystem).toEqual([URI + '|20240101']);
    expect(none.matches).toEqual([]);
    const back = await translate(TARGET, 'T1', URI);
    expect(back.result).toBe(false);
    expect(back.usedSystem).toEqual([URI + '|20240101']);
    expect(back.matches).toEqual([]);
  });

  test('with used: the map is resolved by {base}{used}{key} (the url a translation names), not by {base}{key}', async () => {
    expect(await factory.findImplicitConceptMap(BASE + '777', null)).toBeNull();
    const cm = await factory.findImplicitConceptMap(BASE + 'to-777', null);
    expect(cm && cm.url).toBe(BASE + 'to-777');
    expect((await factory.findImplicitConceptMap(BASE + 'to-777', '20240101')).url).toBe(BASE + 'to-777');
    expect(await factory.findImplicitConceptMap(BASE + 'to-777', '19990101')).toBeNull();
    const named = await post('ConceptMap/$translate', [
      { name: 'url', valueUri: BASE + 'to-777' },
      { name: 'system', valueUri: URI },
      { name: 'sourceCode', valueCode: '100' },
    ]);
    expect(named.status).toBe(200);
    const np = named.body.parameter || [];
    expect(np.find((p) => p.name === 'result').valueBoolean).toBe(true);
    expect(np.filter((p) => p.name === 'used-conceptmap').map((p) => p.valueUri)).toEqual([BASE + 'to-777|20240101']);
    const res = await post('ConceptMap/$translate', [
      { name: 'url', valueUri: BASE + '777' },
      { name: 'system', valueUri: URI },
      { name: 'sourceCode', valueCode: '100' },
    ]);
    // {base}{key} is a map the server doesn't know: no translation, and the issue says why
    // (upstream's translate.js, tx-ecosystem translate-map-unknown)
    expect(res.status).toBe(200);
    const ps = res.body.parameter || [];
    expect(ps.find((p) => p.name === 'result').valueBoolean).toBe(false);
    expect(JSON.stringify(ps)).toContain('TRANSLATE_CONCEPTMAP_UNKNOWN');
  });

  test('without used: the map is offered only where it translates, named by its own URL, and resolved by URL', async () => {
    const plain = await loadSqliteV2Factory(tx.i18n, plainFile);
    try {
      const maps = [];
      await plain.findImplicitConceptMaps(maps, URI, null, TARGET, '200');
      expect(maps).toEqual([]);
      await plain.findImplicitConceptMaps(maps, TARGET, null, URI, 'T1');
      expect(maps).toEqual([]);
      await plain.findImplicitConceptMaps(maps, URI, null, TARGET, '100');
      expect(maps.map((m) => m.url)).toEqual([BASE + '777']);
      const byUrl = await plain.findImplicitConceptMap(BASE + '777', null);
      expect(byUrl && byUrl.url).toBe(BASE + '777');
      expect(await plain.findImplicitConceptMap(BASE + '777', '20240101')).toBeTruthy();
      expect(await plain.findImplicitConceptMap(BASE + '777', '99999999')).toBeNull();
    } finally {
      plain.store.close();
    }
  });

  test('a literal of fhir_type date is reported as a dateTime (written directly via builder)', async () => {
    const res = await post('CodeSystem/$lookup', [
      { name: 'system', valueUri: URI }, { name: 'code', valueCode: '100' }]);
    expect(res.status).toBe(200);
    const p = res.body.parameter.find((x) => x.name === 'property' && x.part[0].valueCode === 'valid-start-date');
    expect(p.part[1]).toEqual({ name: 'value', valueDateTime: '1970-01-01' });
  });
});

// ---------------------------------------------------------------------------
// 7. meta expansionLimits.wholeSystem = 'refuse' (OMOP whole-system $expand)
// ---------------------------------------------------------------------------
describe('meta expansionLimits.wholeSystem refuse', () => {
  const URI = 'http://example.org/omop-like';

  beforeAll(async () => {
    const file = path.join(dir, 'whole-refuse.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: URI, version: '20250227', name: 'OmopLike' });
    b.concept('1', { display: 'One' });
    b.concept('2', { display: 'Two' });
    b.reading({ meta: { expansionLimits: { wholeSystem: 'refuse' } } });
    b.finish();
    await loadAndRegister(URI, file, '20250227');
  });

  test('whole-system $expand returns HTTP 422 too-costly CODESYSTEM_TOO_LARGE_TO_ITERATE', async () => {
    const res = await post('ValueSet/$expand', [
      { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI }] } } },
    ]);
    expect(res.status).toBe(422);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue).toHaveLength(1);
    const issue = res.body.issue[0];
    expect(issue.severity).toBe('error');
    expect(issue.code).toBe('too-costly');
    expect(issue.details).toEqual({
      text: `The code system '${URI}' is too large to iterate`,
      coding: [{ system: 'http://hl7.org/fhir/tools/CodeSystem/tx-issue-type', code: 'too-costly' }],
    });
    expect(issue.extension).toEqual([
      { url: 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id', valueString: 'CODESYSTEM_TOO_LARGE_TO_ITERATE' },
    ]);
    expect(issue.diagnostics).toBeUndefined();
  });

  test('whole-system $expand with count=0 still returns HTTP 200 with total', async () => {
    const res = await post('ValueSet/$expand', [
      { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI }] } } },
      { name: 'count', valueInteger: 0 },
    ]);
    expect(res.status).toBe(200);
    expect(res.body.expansion.total).toBe(2);
  });
});
