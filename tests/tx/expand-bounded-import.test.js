/**
 * Tests for bounded child-import stop propagation into pure union-imported ValueSets
 * (tx/workers/expand.js + tx/sqlite-v2/provider.js).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');
const { pageSettings } = require('../../tx/library/expansion-pages');
const { ValueSetExpander, ExpandWorker } = require('../../tx/workers/expand');
const ValueSet = require('../../tx/library/valueset');
const { CodeSystem } = require('../../tx/library/codesystem');
const { SearchFilterText } = require('../../tx/library/designations');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
const { OperationContext } = require('../../tx/operation-context');
const { TxParameters } = require('../../tx/params');
const { Languages } = require('../../library/i18n/languages');
const { TestUtilities } = require('../test-utilities');

const CS_URL = 'http://example.org/fhir/CodeSystem/bounded-import';
const N = 300;
const codes = Array.from({ length: N }, (_, i) => 'b' + String(i).padStart(3, '0'));
const CS = {
  resourceType: 'CodeSystem',
  url: CS_URL,
  version: '1.0.0',
  status: 'active',
  language: 'en',
  content: 'complete',
  concept: codes.map((code, i) => ({
    code,
    // Reverse alphabetical display so sort=display differs completely from design order
    display: 'Disp-' + String(N - 1 - i).padStart(3, '0') + '-' + code
  }))
};

const makeVs = (name, compose) => ({
  resourceType: 'ValueSet',
  url: 'http://example.org/fhir/ValueSet/bounded-import-' + name,
  version: '1.0.0',
  status: 'active',
  compose
});

const LEAF_300 = makeVs('leaf-300', { include: [{ system: CS_URL }] });
const LEAF_49 = makeVs('leaf-49', { include: [{ system: CS_URL, concept: codes.slice(0, 49).map(code => ({ code })) }] });
const LEAF_50 = makeVs('leaf-50', { include: [{ system: CS_URL, concept: codes.slice(0, 50).map(code => ({ code })) }] });
const LEAF_100 = makeVs('leaf-100', { include: [{ system: CS_URL, concept: codes.slice(0, 100).map(code => ({ code })) }] });
const LEAF_101 = makeVs('leaf-101', { include: [{ system: CS_URL, concept: codes.slice(0, 101).map(code => ({ code })) }] });
const LEAF_TAIL = makeVs('leaf-tail', { include: [{ system: CS_URL, concept: codes.slice(200, 260).map(code => ({ code })) }] });
const MID_NESTED = makeVs('mid-nested', { include: [{ valueSet: [LEAF_300.url] }] });

const ALL_IMPORTS = [LEAF_300, LEAF_49, LEAF_50, LEAF_100, LEAF_101, LEAF_TAIL, MID_NESTED];

let seq = 0;
function expand(app, compose, { offset, count, threshold, extra = [], resources = [] } = {}) {
  seq++;
  const vs = makeVs('outer-' + seq, compose);
  const parameter = [
    { name: 'tx-resource', resource: CS },
    ...ALL_IMPORTS.map(resource => ({ name: 'tx-resource', resource })),
    ...resources.map(resource => ({ name: 'tx-resource', resource })),
    { name: 'valueSet', resource: vs },
    ...extra
  ];
  if (offset !== undefined) parameter.push({ name: 'offset', valueInteger: offset });
  if (count !== undefined) parameter.push({ name: 'count', valueInteger: count });
  let req = request(app).post('/tx/r5/ValueSet/$expand').set('Content-Type', 'application/json');
  if (threshold !== undefined) req = req.set('x-too-costly-threshold', String(threshold));
  return req.send({ resourceType: 'Parameters', parameter });
}

const codesOf = (res) => (res.body.expansion?.contains || []).map(c => c.code);

describe('bounded child-import stop propagation into union-imported ValueSets', () => {
  let app;

  beforeAll(async () => {
    pageSettings.enabled = false;
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    pageSettings.enabled = true;
    await shutdownTestApp();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('paged pure-union import stops child early at totalCutoff instead of materializing all codes', async () => {
    const childSizes = [];
    const orig = ValueSetExpander.prototype.expandValueSet;
    jest.spyOn(ValueSetExpander.prototype, 'expandValueSet').mockImplementation(async function (...args) {
      const r = await orig.apply(this, args);
      childSizes.push((r.expansion.contains || []).length);
      return r;
    });

    const res = await expand(app, { include: [{ valueSet: [LEAF_300.url] }] }, { offset: 0, count: 10, threshold: 50 });
    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(codes.slice(0, 10));
    expect(res.body.expansion.total).toBeUndefined();
    expect(childSizes).toEqual([50]);
  });

  test('exact boundary totals at limitCount-1, limitCount, offset+count, and offset+count+1 match unbounded semantics', async () => {
    const r49 = await expand(app, { include: [{ valueSet: [LEAF_49.url] }] }, { offset: 0, count: 10, threshold: 50 });
    expect(r49.status).toBe(200);
    expect(codesOf(r49)).toEqual(codes.slice(0, 10));
    expect(r49.body.expansion.total).toBe(49);

    const r50 = await expand(app, { include: [{ valueSet: [LEAF_50.url] }] }, { offset: 0, count: 10, threshold: 50 });
    expect(r50.status).toBe(200);
    expect(codesOf(r50)).toEqual(codes.slice(0, 10));
    expect(r50.body.expansion.total).toBeUndefined();

    // Deep paging: offset+count (100) > threshold (50)
    const r100 = await expand(app, { include: [{ valueSet: [LEAF_100.url] }] }, { offset: 80, count: 20, threshold: 50 });
    expect(r100.status).toBe(200);
    expect(codesOf(r100)).toEqual(codes.slice(80, 100));
    expect(r100.body.expansion.total).toBe(100);

    const r101 = await expand(app, { include: [{ valueSet: [LEAF_101.url] }] }, { offset: 80, count: 20, threshold: 50 });
    expect(r101.status).toBe(200);
    expect(codesOf(r101)).toEqual(codes.slice(80, 100));
    expect(r101.body.expansion.total).toBeUndefined();
  });

  test('overlapping multi-include union fills the exact deduplicated page even when child repeats all earlier codes', async () => {
    const first30 = makeVs('first-30', { include: [{ system: CS_URL, concept: codes.slice(0, 30).map(code => ({ code })) }] });
    const res = await expand(app, {
      include: [{ valueSet: [first30.url] }, { valueSet: [LEAF_300.url] }]
    }, { offset: 0, count: 40, threshold: 50, resources: [first30] });
    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(codes.slice(0, 40));
    expect(res.body.expansion.total).toBeUndefined();
  });

  test('nested 3-level union import propagates bound transitively to leaf', async () => {
    const childSizes = [];
    const orig = ValueSetExpander.prototype.expandValueSet;
    jest.spyOn(ValueSetExpander.prototype, 'expandValueSet').mockImplementation(async function (...args) {
      const r = await orig.apply(this, args);
      childSizes.push((r.expansion.contains || []).length);
      return r;
    });

    const res = await expand(app, { include: [{ valueSet: [MID_NESTED.url] }] }, { offset: 0, count: 10, threshold: 50 });
    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(codes.slice(0, 10));
    expect(res.body.expansion.total).toBeUndefined();
    expect(childSizes.every(n => n <= 50)).toBe(true);
  });

  test('intersection (multiple valueSet entries in one include) does not truncate first import early', async () => {
    const res = await expand(app, {
      include: [{ valueSet: [LEAF_300.url, LEAF_TAIL.url] }]
    }, { offset: 0, count: 10, threshold: 50 });
    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(codes.slice(200, 210));
    expect(res.body.expansion.total).toBeUndefined();
  });

  test('exclude clause disables child truncation so excluded prefix codes do not starve the page', async () => {
    const res = await expand(app, {
      include: [{ valueSet: [LEAF_300.url] }],
      exclude: [{ system: CS_URL, concept: codes.slice(0, 60).map(code => ({ code })) }]
    }, { offset: 0, count: 10, threshold: 50 });
    expect(res.status).toBe(200);
    expect(codesOf(res)).toEqual(codes.slice(60, 70));
    expect(res.body.expansion.total).toBeUndefined();
  });

  test('sort=display disables child truncation and returns exact sorted slice', async () => {
    const sort = [{ name: 'sort', valueString: 'display' }];
    const whole = await expand(app, { include: [{ valueSet: [LEAF_300.url] }] }, { extra: sort });
    expect(whole.status).toBe(200);
    const paged = await expand(app, { include: [{ valueSet: [LEAF_300.url] }] }, { offset: 0, count: 10, threshold: 50, extra: sort });
    expect(paged.status).toBe(200);
    expect(codesOf(paged)).toEqual(codesOf(whole).slice(0, 10));
  });

  test('count=0 does not truncate child and returns exact total', async () => {
    const res = await expand(app, { include: [{ valueSet: [LEAF_300.url] }] }, { count: 0, threshold: 50 });
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains).toBeUndefined();
    expect(res.body.expansion.total).toBe(300);
  });
});

describe('sqlite-v2 processSelection importBound slicing', () => {
  let dir;
  let factory;
  let langDefs;
  let i18n;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sqlite-v2-import-bound-'));
    const dbPath = path.join(dir, 'test.db');
    const b = new TerminologyBuilder(dbPath, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/v2-bounded', version: '1.0' });
    b.reading({
      filters: [{ code: 'grp', operators: ['='], reads: 'grp' }]
    });
    const grp = b.property({ code: 'grp', shape: 'literal', fhirType: 'code' });
    for (let i = 0; i < 500; i++) {
      const cid = b.concept('v' + String(i).padStart(3, '0'), { active: true, display: 'Val ' + i });
      b.literal(cid, grp, i < 30 ? 'small' : 'big');
      b.literal(cid, grp, 'all');
    }
    b.finish();

    langDefs = await TestUtilities.loadLanguageDefinitions();
    i18n = await TestUtilities.loadTranslations(langDefs);
    factory = new SqliteV2Factory(i18n, dbPath);
    await factory.load();
  });

  afterAll(async () => {
    if (factory && factory.store) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  test('when selection.total >= totalCutoff, processSelection materializes only pageEnd rows and marks truncatedByBound', async () => {
    const op = new OperationContext(Languages.fromAcceptLanguage('en-US', langDefs, false), i18n);
    const provider = await factory.build(op, []);
    const params = new TxParameters(langDefs, i18n, false);
    const rowSpy = jest.spyOn(provider.store, 'conceptRows');
    const desigSpy = jest.spyOn(provider.store, 'designationRows');
    try {
      const sel = await provider.processSelection(
        params,
        [{ system: 'http://example.org/v2-bounded', filter: [{ property: 'grp', op: '=', value: 'all' }] }],
        [],
        false,
        -1,
        -1,
        { valueSet: { url: 'http://example.org/vs/all', version: '1.0' }, importBound: { pageEnd: 10, totalCutoff: 50 } }
      );
      expect(sel.total).toBe(500);
      expect(sel.truncatedByBound).toBe(true);
      const got = [];
      while (await provider.filterMore(null, sel.sets[0])) {
        got.push(await provider.code(await provider.filterConcept(null, sel.sets[0])));
      }
      expect(got).toHaveLength(10);
      expect(got[0]).toBe('v000');
      expect(got[9]).toBe('v009');
      // Only 10 concept rows fetched in one statement, 0 designation queries
      expect(rowSpy).toHaveBeenCalledTimes(1);
      expect(rowSpy.mock.calls[0][0]).toHaveLength(10);
      expect(desigSpy).not.toHaveBeenCalled();
    } finally {
      rowSpy.mockRestore();
      desigSpy.mockRestore();
      await provider.close();
    }
  });

  test('when selection.total < totalCutoff, processSelection returns all rows without truncation', async () => {
    const op = new OperationContext(Languages.fromAcceptLanguage('en-US', langDefs, false), i18n);
    const provider = await factory.build(op, []);
    const params = new TxParameters(langDefs, i18n, false);
    try {
      const sel = await provider.processSelection(
        params,
        [{ system: 'http://example.org/v2-bounded', filter: [{ property: 'grp', op: '=', value: 'small' }] }],
        [],
        false,
        -1,
        -1,
        { valueSet: { url: 'http://example.org/vs/small', version: '1.0' }, importBound: { pageEnd: 10, totalCutoff: 50 } }
      );
      expect(sel.total).toBe(30);
      expect(sel.truncatedByBound).toBeFalsy();
      const got = [];
      while (await provider.filterMore(null, sel.sets[0])) {
        got.push(await provider.code(await provider.filterConcept(null, sel.sets[0])));
      }
      expect(got).toHaveLength(30);
    } finally {
      await provider.close();
    }
  });

  test('end-to-end union import over sqlite-v2 with unrelated global supplement fetches only pageEnd rows and returns page even over internalLimit', async () => {
    const uzSupp = new CodeSystem({
      resourceType: 'CodeSystem',
      url: 'http://example.org/cs/v2-bounded-uz',
      version: '1.0',
      status: 'active',
      content: 'supplement',
      supplements: 'http://example.org/v2-bounded',
      language: 'uz',
      extension: [
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-type', valueCode: 'lang-pack' },
        { url: 'http://hl7.org/fhir/StructureDefinition/codesystem-supplement-global', valueBoolean: true }
      ],
      concept: Array.from({ length: 500 }, (_, i) => ({
        code: 'v' + String(i).padStart(3, '0'),
        designation: [{ language: 'uz', value: 'UZ ' + i }]
      }))
    });
    const childBig = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/v2-child-big',
      version: '1.0',
      status: 'active',
      compose: { include: [{ system: 'http://example.org/v2-bounded', filter: [{ property: 'grp', op: '=', value: 'all' }] }] }
    });
    const childWhole = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/v2-child-whole',
      version: '1.0',
      status: 'active',
      compose: { include: [{ system: 'http://example.org/v2-bounded' }] }
    });
    const childSmall = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/v2-child-small',
      version: '1.0',
      status: 'active',
      compose: { include: [{ system: 'http://example.org/v2-bounded', filter: [{ property: 'grp', op: '=', value: 'small' }] }] }
    });
    const outer = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/v2-outer-union',
      version: '1.0',
      status: 'active',
      compose: { include: [{ valueSet: [childBig.url] }, { valueSet: [childSmall.url] }] }
    });
    const outerWhole = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/v2-outer-whole',
      version: '1.0',
      status: 'active',
      compose: { include: [{ valueSet: [childWhole.url] }] }
    });

    const vsByUrl = new Map([[childBig.url, childBig], [childWhole.url, childWhole], [childSmall.url, childSmall]]);
    const fakeProvider = {
      getFhirVersion: () => '5.0.0',
      getCodeSystemProvider: async (opContext, url, version, supplements) =>
        (url === 'http://example.org/v2-bounded' ? await factory.build(opContext, supplements) : null),
      findValueSet: async (opContext, url) => vsByUrl.get(url) || null,
      listCodeSystemVersions: async () => ['1.0'],
      loadSupplements: (url) => (url === 'http://example.org/v2-bounded' ? [uzSupp] : [])
    };
    const fakeLog = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };

    const run = async (vs, internalLimit, externalLimit) => {
      const langs = Languages.fromAcceptLanguage('en-US', langDefs, true);
      const op = new OperationContext(langs, i18n);
      const worker = new ExpandWorker(op, fakeLog, fakeProvider, langDefs, i18n, internalLimit, externalLimit);
      worker.additionalResources = [childBig, childWhole, childSmall, uzSupp];
      const params = new TxParameters(langDefs, i18n, false);
      params.HTTPLanguages = langs;
      params.offset = 0;
      params.count = 10;
      worker.params = params;
      const expander = new ValueSetExpander(worker, params);
      try {
        return await expander.expand(vs, new SearchFilterText(''));
      } finally {
        await op.closeProviders();
      }
    };

    const rowSpy = jest.spyOn(factory.store, 'conceptRows');
    const desigSpy = jest.spyOn(factory.store, 'designationRows');
    try {
      // 500 <= internalLimit (1000), >= externalLimit (50): fetches only 10 rows & 0 designations
      const res = await run(outer, 1000, 50);
      expect(res.expansion.contains).toHaveLength(10);
      expect(res.expansion.contains[0].code).toBe('v000');
      expect(res.expansion.contains[0].display).toBe('Val 0');
      expect(res.expansion.total).toBeUndefined();
      expect((res.expansion.parameter || []).filter(p => p.name === 'used-supplement')).toEqual([]);
      expect(rowSpy).toHaveBeenCalledTimes(1);
      expect(rowSpy.mock.calls[0][0]).toHaveLength(10);
      expect(desigSpy).not.toHaveBeenCalled();

      // 500 > internalLimit (100): processSelection path returns the page with no total (matching general walk)
      rowSpy.mockClear();
      desigSpy.mockClear();
      const resOverFiltered = await run(outer, 100, 50);
      expect(resOverFiltered.expansion.contains.map(c => c.code)).toEqual(
        Array.from({ length: 10 }, (_, i) => 'v' + String(i).padStart(3, '0'))
      );
      expect(resOverFiltered.expansion.total).toBeUndefined();
      expect(rowSpy).toHaveBeenCalledTimes(1);
      expect(rowSpy.mock.calls[0][0]).toHaveLength(10);
      expect(desigSpy).not.toHaveBeenCalled();

      // Whole-system import with 500 > internalLimit (100) also returns the page with no total
      rowSpy.mockClear();
      desigSpy.mockClear();
      const resOverWhole = await run(outerWhole, 100, 50);
      expect(resOverWhole.expansion.contains.map(c => c.code)).toEqual(
        Array.from({ length: 10 }, (_, i) => 'v' + String(i).padStart(3, '0'))
      );
      expect(resOverWhole.expansion.total).toBeUndefined();
      expect(rowSpy).toHaveBeenCalledTimes(1);
      expect(rowSpy.mock.calls[0][0]).toHaveLength(10);
      expect(desigSpy).not.toHaveBeenCalled();
    } finally {
      rowSpy.mockRestore();
      desigSpy.mockRestore();
    }
  });
});

describe('general walk path with imported ValueSet exceeding internalLimit', () => {
  test('paged union import over FhirCodeSystemProvider returns the page with no total for both whole-system and listed children over internalLimit', async () => {
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    const i18n = await TestUtilities.loadTranslations(langDefs);
    const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');

    const csRes = new CodeSystem(CS, 'R5');
    const childWhole = new ValueSet(LEAF_300, 'R5');
    const childListed = new ValueSet(makeVs('leaf-300-listed', {
      include: [{ system: CS_URL, concept: codes.map(code => ({ code })) }]
    }), 'R5');
    const outerWhole = new ValueSet(makeVs('outer-walk-over-whole', {
      include: [{ valueSet: [childWhole.url] }]
    }), 'R5');
    const outerListed = new ValueSet(makeVs('outer-walk-over-listed', {
      include: [{ valueSet: [childListed.url] }]
    }), 'R5');

    const vsByUrl = new Map([[childWhole.url, childWhole], [childListed.url, childListed]]);
    const fakeProvider = {
      getFhirVersion: () => '5.0.0',
      createCodeSystemProvider: async (opContext, resource, supplements) =>
        new FhirCodeSystemProvider(opContext, resource, supplements || []),
      getCodeSystemProvider: async (opContext, url, _version, supplements) =>
        (url === CS_URL ? new FhirCodeSystemProvider(opContext, csRes, supplements || []) : null),
      findValueSet: async (_opContext, url) => vsByUrl.get(url) || null,
      listCodeSystemVersions: async () => ['1.0.0'],
      loadSupplements: () => []
    };
    const fakeLog = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };

    const run = async (vs) => {
      const langs = Languages.fromAcceptLanguage('en-US', langDefs, true);
      const op = new OperationContext(langs, i18n);
      // 300 codes > internalLimit (100) > externalLimit (50)
      const worker = new ExpandWorker(op, fakeLog, fakeProvider, langDefs, i18n, 100, 50);
      worker.additionalResources = [csRes, childWhole, childListed];
      const params = new TxParameters(langDefs, i18n, false);
      params.HTTPLanguages = langs;
      params.offset = 0;
      params.count = 10;
      worker.params = params;
      const expander = new ValueSetExpander(worker, params);
      try {
        return await expander.expand(vs, new SearchFilterText(''));
      } finally {
        await op.closeProviders();
      }
    };

    const resWhole = await run(outerWhole);
    expect(resWhole.expansion.contains.map(c => c.code)).toEqual(codes.slice(0, 10));
    expect(resWhole.expansion.total).toBeUndefined();

    const resListed = await run(outerListed);
    expect(resListed.expansion.contains.map(c => c.code)).toEqual(codes.slice(0, 10));
    expect(resListed.expansion.total).toBeUndefined();
  });
});

describe('multi-version child ValueSet disables importBound to preserve cross-version dedup total and paging', () => {
  test('child combining two overlapping versions of the same CodeSystem is not truncated by importBound', async () => {
    const langDefs = await TestUtilities.loadLanguageDefinitions();
    const i18n = await TestUtilities.loadTranslations(langDefs);
    const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');

    const MV_URL = 'http://example.org/cs/multi-ver-bounded';
    // 30 codes in v1 and the exact same 30 codes in v2 => 60 versioned items in child,
    // collapsing to only 30 distinct (system, code) items in a single-version outer ValueSet.
    const csV1 = new CodeSystem({
      resourceType: 'CodeSystem',
      url: MV_URL,
      version: '1.0.0',
      status: 'active',
      content: 'complete',
      concept: Array.from({ length: 30 }, (_, i) => ({ code: 'm' + i, display: 'V1 ' + i }))
    }, 'R5');
    const csV2 = new CodeSystem({
      resourceType: 'CodeSystem',
      url: MV_URL,
      version: '2.0.0',
      status: 'active',
      content: 'complete',
      concept: Array.from({ length: 30 }, (_, i) => ({ code: 'm' + i, display: 'V2 ' + i }))
    }, 'R5');

    const multiChild = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/multi-ver-child',
      version: '1.0.0',
      status: 'active',
      compose: {
        include: [
          { system: MV_URL, version: '1.0.0' },
          { system: MV_URL, version: '2.0.0' }
        ]
      }
    }, 'R5');
    const outer = new ValueSet({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs/multi-ver-outer',
      version: '1.0.0',
      status: 'active',
      compose: { include: [{ valueSet: [multiChild.url] }] }
    }, 'R5');

    const fakeProvider = {
      getFhirVersion: () => '5.0.0',
      createCodeSystemProvider: async (opContext, resource, supplements) =>
        new FhirCodeSystemProvider(opContext, resource, supplements || []),
      getCodeSystemProvider: async (opContext, url, version, supplements) => {
        if (url !== MV_URL) return null;
        return new FhirCodeSystemProvider(opContext, version === '2.0.0' ? csV2 : csV1, supplements || []);
      },
      findValueSet: async (_opContext, url) => (url === multiChild.url ? multiChild : null),
      listCodeSystemVersions: async () => ['1.0.0', '2.0.0'],
      loadSupplements: () => []
    };
    const fakeLog = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} };

    const langs = Languages.fromAcceptLanguage('en-US', langDefs, true);
    const op = new OperationContext(langs, i18n);
    // externalLimit=50: child has 60 versioned items (>= 50), but outer collapses to 30 (< 50),
    // so outer MUST still report total=30 and return the requested page accurately.
    const worker = new ExpandWorker(op, fakeLog, fakeProvider, langDefs, i18n, 1000, 50);
    worker.additionalResources = [csV1, csV2, multiChild];
    const params = new TxParameters(langDefs, i18n, false);
    params.HTTPLanguages = langs;
    params.offset = 20;
    params.count = 10;
    worker.params = params;
    const expander = new ValueSetExpander(worker, params);
    try {
      const res = await expander.expand(outer, new SearchFilterText(''));
      expect(res.expansion.total).toBe(30);
      expect(res.expansion.contains.map(c => c.code)).toEqual(
        Array.from({ length: 10 }, (_, i) => 'm' + (20 + i))
      );
    } finally {
      await op.closeProviders();
    }
  });
});
