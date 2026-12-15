/**
 * $expand: pages past the first are slices of the whole expansion (tx/library/expansion-pages.js).
 *
 * Each page was expanded from scratch, filter and all, so a client paging through an expansion paid
 * for the whole of it on every page. Now a page past the first (offset > 0) expands the whole
 * expansion once, when it is under PAGE_ROWS rows, keeps it in the expansion cache, and answers
 * with its slice; later pages are slices too. A page is the same answer either way: every test
 * compares it with the page expanded on its own.
 */
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { pageSettings, sliceable, whole, slicePage, PAGE_ROWS } = require('../../tx/library/expansion-pages');
const { ExpandWorker } = require('../../tx/workers/expand');
const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');

const CS_URL = 'http://example.org/fhir/CodeSystem/expansion-pages';
const N = 120;
const codes = Array.from({ length: N }, (_, i) => 'c' + String(i).padStart(3, '0'));
const CS = {
  resourceType: 'CodeSystem', url: CS_URL, version: '1.0.0', status: 'active', content: 'complete',
  property: [{ code: 'grade', type: 'code' }],
  concept: codes.map((code, i) => ({
    code, display: 'Display ' + code,
    designation: [{ language: 'de', value: 'Anzeige ' + code }],
    property: [{ code: 'grade', valueCode: 'g' + (i % 3) }]
  }))
};
const OTHER_URL = 'http://example.org/fhir/CodeSystem/expansion-pages-other';
const OTHER = {
  resourceType: 'CodeSystem', url: OTHER_URL, version: '2.0.0', status: 'active', content: 'complete',
  concept: Array.from({ length: 30 }, (_, i) => ({ code: 'o' + i, display: 'Other ' + i }))
};
const HIER_URL = 'http://example.org/fhir/CodeSystem/expansion-pages-hierarchy';
const HIER = {
  resourceType: 'CodeSystem', url: HIER_URL, version: '1.0.0', status: 'active', content: 'complete', hierarchyMeaning: 'is-a',
  concept: Array.from({ length: 10 }, (_, i) => ({
    code: 'p' + i, display: 'Parent ' + i,
    concept: Array.from({ length: 5 }, (_, j) => ({ code: `p${i}c${j}`, display: `Child ${i}.${j}` }))
  }))
};

let vsCounter = 0;
function valueSet(compose) {
  vsCounter++;
  return { resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/expansion-pages-' + vsCounter, version: '1.0.0', status: 'active', compose };
}

function expand(app, vs, { offset, count, extra = [] } = {}) {
  const parameter = [{ name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: OTHER }, { name: 'tx-resource', resource: HIER }, { name: 'valueSet', resource: vs }, ...extra];
  if (offset !== undefined) parameter.push({ name: 'offset', valueInteger: offset });
  if (count !== undefined) parameter.push({ name: 'count', valueInteger: count });
  return request(app).post('/tx/r5/ValueSet/$expand').set('Content-Type', 'application/json').send({ resourceType: 'Parameters', parameter });
}

// the answer without what differs between any two expansions
function comparable(body) {
  const b = JSON.parse(JSON.stringify(body));
  delete b.expansion.identifier;
  delete b.expansion.timestamp;
  delete b.id;
  return b;
}

describe('slicePage', () => {
  const rows = () => ({
    resourceType: 'ValueSet',
    expansion: {
      identifier: 'x', total: 5, offset: 0,
      parameter: [{ name: 'filter', valueString: 'f' }, { name: 'offset', valueInteger: 0 }, { name: 'count', valueInteger: 10 }],
      contains: [1, 2, 3, 4, 5].map(i => ({ code: 'c' + i }))
    }
  });

  test('the page, with its offset and count, and the rows unchanged', () => {
    const r = rows();
    const before = JSON.stringify(r);
    const page = slicePage(r, 2, 2);
    expect(page.expansion.contains.map(c => c.code)).toEqual(['c3', 'c4']);
    expect(page.expansion.offset).toBe(2);
    expect(page.expansion.parameter).toEqual([{ name: 'filter', valueString: 'f' }, { name: 'offset', valueInteger: 2 }, { name: 'count', valueInteger: 2 }]);
    expect(page.expansion.total).toBe(5);
    expect(JSON.stringify(r)).toBe(before);
    expect(slicePage(r, 10, 2).expansion.contains).toBeUndefined();
  });

  test('sliceable and whole', () => {
    expect(sliceable(rows())).toBe(true);
    expect(whole(rows(), 10)).toBe(true);
    expect(whole(rows(), 5)).toBe(false); // as many as were asked for: maybe more
    const nested = rows();
    nested.expansion.contains[0].contains = [{ code: 'x' }];
    expect(sliceable(nested)).toBe(false);
    const noTotal = rows();
    delete noTotal.expansion.total;
    expect(whole(noTotal, 10)).toBe(false);
    const issue = rows();
    issue.expansion.extension = [{ url: 'http://hl7.org/fhir/StructureDefinition/expansion-issue', valueReference: { reference: '#oo1' } }];
    expect(whole(issue, 10)).toBe(false);
    const noParams = rows();
    noParams.expansion.parameter = [];
    expect(sliceable(noParams)).toBe(false);
  });
});

describe('$expand: pages past the first, sliced from the whole expansion', () => {
  let app;
  let cache;
  beforeAll(async () => {
    app = await getTestApp();
    cache = getTxModule().endpoints[0].expansionCache;
    // kept however fast they are (these take a few ms, under ExpansionCache.MIN_CACHE_TIME_MS)
    cache.forceCaching = true;
  }, 60000);
  afterAll(async () => {
    cache.forceCaching = false;
    pageSettings.enabled = true;
    pageSettings.rows = PAGE_ROWS;
    await shutdownTestApp();
  });
  afterEach(() => {
    jest.restoreAllMocks();
    pageSettings.enabled = true;
    pageSettings.rows = PAGE_ROWS;
  });

  // every page, sliced, then each again expanded on its own: the same answer
  async function pagesAreTheSame(vs, { count = 25, extra = [] } = {}) {
    const sliced = [];
    for (let offset = 0; offset <= N + count; offset += count) {
      const res = await expand(app, vs, { offset, count, extra });
      expect(res.status).toBe(200);
      sliced.push(res.body);
    }
    pageSettings.enabled = false;
    try {
      let i = 0;
      for (let offset = 0; offset <= N + count; offset += count) {
        const res = await expand(app, valueSet(vs.compose), { offset, count, extra });
        expect(res.status).toBe(200);
        const own = comparable(res.body);
        const page = comparable(sliced[i++]);
        // (the value set's url and name differ: a new one, so that nothing is cached)
        own.url = page.url;
        expect([offset, page]).toEqual([offset, own]);
      }
    } finally {
      pageSettings.enabled = true;
    }
    return sliced;
  }

  test.each([
    ['the whole code system', { include: [{ system: CS_URL }] }, []],
    ['a property filter', { include: [{ system: CS_URL, filter: [{ property: 'grade', op: '=', value: 'g1' }] }] }, []],
    ['listed codes, out of order', { include: [{ system: CS_URL, concept: codes.slice(0, 90).reverse().map(code => ({ code })) }] }, []],
    ['an exclude', { include: [{ system: CS_URL }], exclude: [{ system: CS_URL, concept: [{ code: 'c003' }, { code: 'c050' }] }] }, []],
    ['a text filter', { include: [{ system: CS_URL }] }, [{ name: 'filter', valueString: 'Display c0' }]],
    ['two code systems, a page from each', { include: [{ system: OTHER_URL }, { system: CS_URL, filter: [{ property: 'grade', op: '=', value: 'g2' }] }] }, []],
    ['designations and properties', { include: [{ system: CS_URL }] },
      [{ name: 'includeDesignations', valueBoolean: true }, { name: 'property', valueString: 'grade' }, { name: 'displayLanguage', valueCode: 'de' }]]
  ])('%s: every page is the page expanded on its own', async (_, compose, extra) => {
    await pagesAreTheSame(valueSet(compose), { extra });
  });

  test('page 2 expands the whole expansion once; later pages are slices of it; page 1 alone keeps nothing', async () => {
    const vs = valueSet({ include: [{ system: CS_URL }] });
    const spy = jest.spyOn(ExpandWorker.prototype, 'performExpansion');
    const first = await expand(app, vs, { offset: 0, count: 10 });
    expect(first.body.expansion.contains.map(c => c.code)).toEqual(codes.slice(0, 10));
    expect(spy).toHaveBeenCalledTimes(1);

    const second = await expand(app, vs, { offset: 10, count: 10 });
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy.mock.calls[1][1].count).toBe(10); // (restored once the whole expansion was done)
    expect(second.body.expansion.contains.map(c => c.code)).toEqual(codes.slice(10, 20));
    expect(second.body.expansion.total).toBe(N);

    for (const offset of [20, 50, 110]) {
      const res = await expand(app, vs, { offset, count: 10 });
      expect(res.body.expansion.contains.map(c => c.code)).toEqual(codes.slice(offset, offset + 10));
      expect(res.body.expansion.offset).toBe(offset);
    }
    // a different page size: the same whole expansion
    const other = await expand(app, vs, { offset: 7, count: 33 });
    expect(other.body.expansion.contains.map(c => c.code)).toEqual(codes.slice(7, 40));
    expect(spy).toHaveBeenCalledTimes(2);
  });

  test('an expansion of PAGE_ROWS rows or more: each page on its own, as before', async () => {
    pageSettings.rows = 50;
    const vs = valueSet({ include: [{ system: CS_URL }] });
    const spy = jest.spyOn(ExpandWorker.prototype, 'performExpansion');
    for (const offset of [10, 20, 30]) {
      const res = await expand(app, vs, { offset, count: 10 });
      expect(res.body.expansion.contains.map(c => c.code)).toEqual(codes.slice(offset, offset + 10));
    }
    // the first 50 rows once (not the whole expansion: not kept, and not tried again), then each page
    expect(spy).toHaveBeenCalledTimes(4);
    // a page past the rows: on its own
    const deep = await expand(app, vs, { offset: 60, count: 10 });
    expect(deep.body.expansion.contains.map(c => c.code)).toEqual(codes.slice(60, 70));
    expect(spy).toHaveBeenCalledTimes(5);
  });

  test('a filter with as many members as the rows: the rows are not built to find that out', async () => {
    // grade g1 is a third of the codes (40): with 30 rows, the set alone says the rows can't be
    // the whole expansion, whatever the other include adds
    pageSettings.rows = 30;
    const compose = { include: [{ system: CS_URL, filter: [{ property: 'grade', op: '=', value: 'g1' }] }, { system: OTHER_URL, concept: [{ code: 'o1' }] }] };
    const g1 = codes.filter((_, i) => i % 3 === 1);
    const vs = valueSet(compose);
    const spy = jest.spyOn(ExpandWorker.prototype, 'performExpansion');
    const read = jest.spyOn(FhirCodeSystemProvider.prototype, 'filterConcept');
    const res = await expand(app, vs, { offset: 10, count: 10 });
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains.map(c => c.code)).toEqual(g1.slice(10, 20));
    // the rows were tried (and stopped before reading the set), then the page on its own - which
    // reads the set to the end of the page, and counts the rest from its size
    expect(spy).toHaveBeenCalledTimes(2);
    expect(read.mock.calls.length).toBeLessThan(g1.length);
    // not tried again
    const again = await expand(app, vs, { offset: 20, count: 10 });
    expect(again.body.expansion.contains.map(c => c.code)).toEqual(g1.slice(20, 30));
    expect(spy).toHaveBeenCalledTimes(3);
    // the same answer as with pages off
    pageSettings.enabled = false;
    const own = await expand(app, valueSet(compose), { offset: 10, count: 10 });
    const page = comparable(res.body);
    const alone = comparable(own.body);
    alone.url = page.url;
    expect(page).toEqual(alone);
  });

  test('a filter with fewer members than the rows, or with something left out of it: the rows are built, and sliced', async () => {
    for (const [rows, compose, extra] of [
      // 40 members, 50 rows
      [50, { include: [{ system: CS_URL, filter: [{ property: 'grade', op: '=', value: 'g1' }] }] }, []],
      // 40 members, 39 rows - but two of the members are excluded, so the set's size says
      // nothing: the expansion has 38 codes, which the rows hold
      [39, { include: [{ system: CS_URL, filter: [{ property: 'grade', op: '=', value: 'g1' }] }], exclude: [{ system: CS_URL, concept: [{ code: 'c001' }, { code: 'c004' }] }] }, []]
    ]) {
      pageSettings.rows = rows;
      const vs = valueSet(compose);
      const spy = jest.spyOn(ExpandWorker.prototype, 'performExpansion');
      const first = await expand(app, vs, { offset: 10, count: 10, extra });
      expect(first.status).toBe(200);
      const second = await expand(app, vs, { offset: 20, count: 10, extra });
      expect(second.body.expansion.contains).toHaveLength(10);
      // the rows once; both pages are slices of them
      expect(spy).toHaveBeenCalledTimes(1);
      spy.mockRestore();
    }
  });

  test('a hierarchy: not sliced (a page of it is flat, the whole of it nested)', async () => {
    const vs = valueSet({ include: [{ system: HIER_URL }] });
    const spy = jest.spyOn(ExpandWorker.prototype, 'performExpansion');
    const res = await expand(app, vs, { offset: 5, count: 5 });
    expect(res.status).toBe(200);
    const again = await expand(app, vs, { offset: 10, count: 5 });
    expect(again.status).toBe(200);
    // the whole once (nested, so not used, and not tried again), then each page
    expect(spy).toHaveBeenCalledTimes(3);
    pageSettings.enabled = false;
    const own = await expand(app, valueSet(vs.compose), { offset: 10, count: 5 });
    expect(again.body.expansion.contains).toEqual(own.body.expansion.contains);
  });

  test('when the whole expansion fails, the page is expanded on its own', async () => {
    const vs = valueSet({ include: [{ system: CS_URL }] });
    const real = ExpandWorker.prototype.performExpansion;
    jest.spyOn(ExpandWorker.prototype, 'performExpansion').mockImplementation(async function (v, params, extra) {
      if (params.offset === 0 && params.count === PAGE_ROWS) {
        throw new Error('too costly as a whole');
      }
      return real.call(this, v, params, extra);
    });
    const res = await expand(app, vs, { offset: 30, count: 10 });
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains.map(c => c.code)).toEqual(codes.slice(30, 40));
    expect(res.body.expansion.parameter.find(p => p.name === 'offset').valueInteger).toBe(30);
  });
});
