/**
 * The expansion cache keeps an expansion by what it used of the request's resources (tx-resource,
 * or its client cache): the code systems, value sets and supplements it looked for, and what it
 * found (tx/library/scope-log.js, ExpansionCache.getScoped). It was keyed on all of them: a
 * client's cache grows through an IG build, and each build starts another, so the same value set
 * was expanded again every time (tx.fhir.org, 2026-12: 11 s for one, each build).
 *
 * The same expansion is used when what it looked for is the same, whatever else the request
 * brings; a resource it used that is different, or one that now stands in front of the server's
 * own (or a supplement that now applies), makes it expand again.
 */
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { ExpandWorker } = require('../../tx/workers/expand');
const { ScopeLog, sameAnswers } = require('../../tx/library/scope-log');
const { ExpansionCache } = require('../../tx/operation-context');
const { CodeSystem } = require('../../tx/library/codesystem');
const { pageSettings } = require('../../tx/library/expansion-pages');

const CS_URL = 'http://example.org/fhir/CodeSystem/scoped';
const cs = (version, codes) => ({
  resourceType: 'CodeSystem', url: CS_URL, version, status: 'active', content: 'complete',
  concept: codes.map(code => ({ code, display: 'Display ' + code }))
});
const CS1 = cs('1.0.0', ['a', 'b', 'c']);
const CS1_CHANGED = cs('1.0.0', ['a', 'b', 'c', 'd']);
const unrelated = (i) => ({
  resourceType: 'CodeSystem', url: 'http://example.org/fhir/CodeSystem/unrelated-' + i, version: '1', status: 'active', content: 'complete',
  concept: [{ code: 'x' + i }]
});
const SUP_URL = 'http://example.org/fhir/CodeSystem/scoped-supplement';
const supplement = (label) => ({
  resourceType: 'CodeSystem', url: SUP_URL, version: '1.0.0', status: 'active', content: 'supplement', supplements: CS_URL,
  concept: [{ code: 'a', designation: [{ language: 'de', value: label }] }]
});
const IMPORTED = (n) => ({ resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/scoped-inner-' + n, version: '1', status: 'active',
  compose: { include: [{ system: CS_URL }] } });
const MIDDLE = (n) => ({ resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/scoped-middle-' + n, version: '1', status: 'active',
  compose: { include: [{ valueSet: [IMPORTED(n).url] }] } });

let n = 0;
const valueSet = (compose) => ({ resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/scoped-' + (++n), version: '1', status: 'active', compose });

function expand(app, vs, resources, extra = []) {
  const parameter = [...resources.map(resource => ({ name: 'tx-resource', resource })), { name: 'valueSet', resource: vs }, ...extra];
  return request(app).post('/tx/r5/ValueSet/$expand').set('Content-Type', 'application/json').send({ resourceType: 'Parameters', parameter });
}
const codesOf = (res) => (res.body.expansion.contains || []).map(c => c.code);

describe('the expansion cache: kept by what the expansion used', () => {
  let app;
  let cache;
  let spy;
  beforeAll(async () => {
    app = await getTestApp();
    cache = getTxModule().endpoints.find(e => e.path === '/tx/r5' || /r5/.test(e.path || '')).expansionCache;
    cache.forceCaching = true;
  }, 60000);
  afterAll(async () => {
    cache.forceCaching = false;
    await shutdownTestApp();
  });
  beforeEach(() => {
    spy = jest.spyOn(ExpandWorker.prototype, 'performExpansion');
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('more resources the expansion doesn\'t use: the same expansion (a client cache growing through a build)', async () => {
    const vs = valueSet({ include: [{ system: CS_URL }] });
    const first = await expand(app, vs, [CS1]);
    expect(first.status).toBe(200);
    expect(codesOf(first)).toEqual(['a', 'b', 'c']);
    const later = await expand(app, vs, [unrelated(1), CS1, unrelated(2), unrelated(3)]);
    expect(later.status).toBe(200);
    expect(later.body.expansion.identifier).toBe(first.body.expansion.identifier);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('a code system it used, changed: expanded again, and each is kept', async () => {
    const vs = valueSet({ include: [{ system: CS_URL }] });
    expect(codesOf(await expand(app, vs, [CS1]))).toEqual(['a', 'b', 'c']);
    expect(codesOf(await expand(app, vs, [CS1_CHANGED]))).toEqual(['a', 'b', 'c', 'd']);
    expect(spy).toHaveBeenCalledTimes(2);
    // both kept: the first again
    expect(codesOf(await expand(app, vs, [unrelated(4), CS1]))).toEqual(['a', 'b', 'c']);
    expect(codesOf(await expand(app, vs, [CS1_CHANGED, unrelated(5)]))).toEqual(['a', 'b', 'c', 'd']);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  test('imports of imports: what the inner value set used counts too', async () => {
    const vs = valueSet({ include: [{ valueSet: [MIDDLE(1).url] }] });
    const first = await expand(app, vs, [MIDDLE(1), IMPORTED(1), CS1]);
    expect(first.status).toBe(200);
    expect(codesOf(first)).toEqual(['a', 'b', 'c']);
    // the same, and more besides
    await expand(app, vs, [unrelated(6), MIDDLE(1), IMPORTED(1), CS1]);
    expect(spy).toHaveBeenCalledTimes(1);
    // the code system the innermost one includes, changed
    expect(codesOf(await expand(app, vs, [MIDDLE(1), IMPORTED(1), CS1_CHANGED]))).toEqual(['a', 'b', 'c', 'd']);
    expect(spy).toHaveBeenCalledTimes(2);
    // the innermost value set, changed
    const narrower = { ...IMPORTED(1), compose: { include: [{ system: CS_URL, concept: [{ code: 'b' }] }] } };
    expect(codesOf(await expand(app, vs, [MIDDLE(1), narrower, CS1]))).toEqual(['b']);
    expect(spy).toHaveBeenCalledTimes(3);
  });

  test('a supplement it uses, changed or added: expanded again', async () => {
    const vs = valueSet({ include: [{ system: CS_URL }] });
    const extra = [{ name: 'useSupplement', valueCanonical: SUP_URL }, { name: 'includeDesignations', valueBoolean: true }];
    const designations = (res) => JSON.stringify((res.body.expansion.contains || []).find(c => c.code === 'a').designation || []);
    const one = await expand(app, vs, [CS1, supplement('Eins')], extra);
    expect(one.status).toBe(200);
    expect(designations(one)).toContain('Eins');
    const two = await expand(app, vs, [CS1, supplement('Uno')], extra);
    expect(two.status).toBe(200);
    expect(designations(two)).toContain('Uno');
    expect(spy).toHaveBeenCalledTimes(2);
    await expand(app, vs, [supplement('Eins'), unrelated(7), CS1], extra);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  test('the server\'s own code system, then the client\'s in front of it: expanded again', async () => {
    const gender = 'http://hl7.org/fhir/administrative-gender';
    const vs = valueSet({ include: [{ system: gender }] });
    const server = await expand(app, vs, [unrelated(8)]);
    expect(server.status).toBe(200);
    expect(codesOf(server)).toContain('female');
    const own = { resourceType: 'CodeSystem', url: gender, version: '99.0.0', status: 'active', content: 'complete', concept: [{ code: 'mine' }] };
    const mine = await expand(app, vs, [unrelated(8), own]);
    expect(mine.status).toBe(200);
    expect(codesOf(mine)).toEqual(['mine']);
    expect(spy).toHaveBeenCalledTimes(2);
    // and without it, the server's again, from the cache
    expect(codesOf(await expand(app, vs, [unrelated(9)]))).toContain('female');
    expect(spy).toHaveBeenCalledTimes(2);
  });

  test('pages are sliced from the expansion kept by what it used, too', async () => {
    const many = cs('2.0.0', Array.from({ length: 60 }, (_, i) => 'p' + String(i).padStart(2, '0')));
    const vs = valueSet({ include: [{ system: CS_URL }] });
    const page = (offset, resources) => expand(app, vs, resources, [{ name: 'offset', valueInteger: offset }, { name: 'count', valueInteger: 10 }]);
    expect(codesOf(await page(10, [many]))).toEqual(many.concept.slice(10, 20).map(c => c.code));
    expect(codesOf(await page(20, [unrelated(10), many]))).toEqual(many.concept.slice(20, 30).map(c => c.code));
    expect(pageSettings.enabled).toBe(true);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('ScopeLog', () => {
  const resources = () => [
    new CodeSystem(CS1),
    new CodeSystem(unrelated(1)),
    new CodeSystem(supplement('Eins'))
  ];

  test('logs what the queries found, and finds the same in other resources that hold it', () => {
    const r = resources();
    const log = new ScopeLog(r);
    expect(ScopeLog.of(log.view)).toBe(log);
    expect(ScopeLog.of(r)).toBeNull();
    const { answerFor } = require('../../tx/library/scope-log');
    log.record('find', [CS_URL, '', 'CodeSystem', true], answerFor('find', [CS_URL, '', 'CodeSystem', true], r));
    log.record('find', ['http://example.org/nothing', '', 'ValueSet', false], answerFor('find', ['http://example.org/nothing', '', 'ValueSet', false], r));
    log.record('supplements', [CS_URL, '', [SUP_URL]], answerFor('supplements', [CS_URL, '', [SUP_URL]], r));
    const deps = log.dependencies();
    expect(deps.map(d => d.kind).sort()).toEqual(['find', 'find', 'supplements']);
    expect(sameAnswers(deps, [new CodeSystem(supplement('Eins')), new CodeSystem(CS1), new CodeSystem(unrelated(2))])).toBe(true);
    // the code system changed; the supplement changed; something now found that wasn't
    expect(sameAnswers(deps, [new CodeSystem(CS1_CHANGED), new CodeSystem(supplement('Eins'))])).toBe(false);
    expect(sameAnswers(deps, [new CodeSystem(CS1), new CodeSystem(supplement('Uno'))])).toBe(false);
    const found = { resourceType: 'ValueSet', url: 'http://example.org/nothing', status: 'active' };
    expect(sameAnswers(deps, [...resources(), new (require('../../tx/library/valueset'))(found)])).toBe(false);
  });

  test('anything else that reads the resources makes it depend on all of them', () => {
    const r = resources();
    const log = new ScopeLog(r);
    expect(log.view.length).toBe(3);
    const deps = log.dependencies();
    expect(deps).toHaveLength(1);
    expect(deps[0].kind).toBe('all');
    expect(sameAnswers(deps, resources())).toBe(true);
    expect(sameAnswers(deps, [...resources(), new CodeSystem(unrelated(2))])).toBe(false);
  });

  test('the same question with another answer (the resources changed under it): all of them', () => {
    const log = new ScopeLog(resources());
    log.record('versions', [CS_URL], '1.0.0|complete');
    log.record('versions', [CS_URL], '');
    expect(log.dependencies()[0].kind).toBe('all');
  });
});

describe('ExpansionCache.getScoped / setScoped', () => {
  test('at most MAX_SCOPED_PER_KEY expansions for one value set; the most recent kept', () => {
    const c = new ExpansionCache(null);
    c.forceCaching = true;
    for (let i = 0; i < ExpansionCache.MAX_SCOPED_PER_KEY + 2; i++) {
      expect(c.setScoped('base', [{ kind: 'versions', args: ['u'], answer: String(i) }], { expansion: { i } }, 0)).toBe(true);
    }
    expect(c.scoped.get('base')).toHaveLength(ExpansionCache.MAX_SCOPED_PER_KEY);
    c.clearAll();
    expect(c.scoped.size).toBe(0);
  });

  test('an entry dropped from the cache is no longer found', () => {
    const c = new ExpansionCache(null);
    c.forceCaching = true;
    c.setScoped('base', [], { expansion: {} }, 0);
    expect(c.getScoped('base', [])).not.toBeNull();
    c.evictOldest(1);
    expect(c.getScoped('base', [])).toBeNull();
    expect(c.scoped.has('base')).toBe(false);
  });
});
