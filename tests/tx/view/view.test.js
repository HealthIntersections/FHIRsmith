// The view of the tx server's content (tx/view/view.js): built from a provider's terminology
// files, CodeSystem resources, the code system providers that list their codes and ConceptMap
// resources; brought up to date when they change; and the module's pages over it.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { TxView } = require('../../../tx/view/view');
const { CodeSystemStore } = require('../../../tx/view/cs-store');
const { ConceptMapStore } = require('../../../tx/view/cm-store');
const { CodeSystem } = require('../../../tx/library/codesystem');
const { CodeSystemProvider } = require('../../../tx/cs/cs-api');
const { HGVSServices, HGVSAnswers } = require('../../../tx/cs/cs-hgvs');
const { OperationContext } = require('../../../tx/operation-context');
const { TxContentBrowser } = require('../../../tx/view/browser');
const pages = require('../../../tx/view/pages');
const { makeV2File } = require('../../mappings/v2-file');

const { TestUtilities } = require('../../test-utilities');

let i18n;
let opContext;
beforeAll(async () => {
  i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
  opContext = new OperationContext('en', i18n);
});

const log = { info: () => {}, warn: () => {}, error: () => {}, debug: () => {} };

/** A provider that lists its codes: flat, through iterator(null) (the default indexIterator) */
class Listed extends CodeSystemProvider {
  constructor(codes) {
    super(opContext, []);
    this.codes = codes;
  }
  hasParents() { return false; }
  async iterator() { return { at: 0 }; }
  async nextContext(it) { return it.at < this.codes.length ? this.codes[it.at++] : null; }
  async code(ctx) { return ctx.code; }
  async display(ctx) { return ctx.display; }
  async definition() { return null; }
  async isInactive(ctx) { return !!ctx.inactive; }
}

/** One that has a hierarchy and no iteratorAll: walked down from its roots */
class Tree extends Listed {
  hasParents() { return true; }
  async iterator(ctx) { return { at: 0, list: this.codes.filter(c => (c.parent || null) === (ctx ? ctx.code : null)) }; }
  async nextContext(it) { return it.at < it.list.length ? it.list[it.at++] : null; }
}

const factory = (system, version, provider) => ({ system: () => system, version: () => version, name: () => `Name of ${system}`, build: async () => provider });

function codeSystems(list) {
  const map = new Map();
  for (const json of list) {
    const cs = new CodeSystem(json);
    map.set(cs.url, cs);
    map.set(`${cs.url}|${cs.version}`, cs); // (the same resource under two keys: held once)
  }
  map.revision = 1;
  return map;
}

const CS = { resourceType: 'CodeSystem', url: 'http://example.org/res', version: '1.0.0', status: 'active', content: 'complete',
  concept: [{ code: 'R1', display: 'Resource one', concept: [{ code: 'R1a', display: 'Resource one a' }] }, { code: 'R2', display: 'Resource two' }] };
const CM = { resourceType: 'ConceptMap', url: 'http://example.org/cm', version: '1', status: 'active',
  group: [{ source: 'http://example.org/res', target: 'http://example.org/listed',
    element: [{ code: 'R1', target: [{ code: 'L1', relationship: 'equivalent' }] }] }] };

describe('mappings: the view of the tx server\'s content', () => {
  let dir;
  let view;
  let provider;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-view-'));
    const file = path.join(dir, 'example.db');
    makeV2File(file, { url: 'http://example.org/v2', version: '1.0', maps: true });
    provider = {
      i18n,
      codeSystemFactories: new Map([
        ['http://example.org/v2', { file, store: {}, system: () => 'http://example.org/v2', version: () => '1.0' }],
        ['http://example.org/listed', factory('http://example.org/listed', '2', new Listed([{ code: 'L1', display: 'Listed one' }, { code: 'L2', display: 'Listed two', inactive: true }]))],
        ['http://example.org/tree', factory('http://example.org/tree', '', new Tree([{ code: 'T', display: 'Top' }, { code: 'T1', display: 'Under', parent: 'T' }]))],
        // one that lists nothing isn't in the view; nor one that can't be asked
        ['http://example.org/none', factory('http://example.org/none', '1', new Listed([]))],
        ['http://example.org/virtual', { system: () => 'http://example.org/virtual', version: () => '1', name: () => 'v', build: async () => { throw new Error('not held here'); } }]
      ]),
      codeSystems: codeSystems([CS,
        { resourceType: 'CodeSystem', url: 'http://example.org/supplement', version: '1', content: 'supplement', supplements: 'http://example.org/res', concept: [{ code: 'R1' }] },
        { resourceType: 'CodeSystem', url: 'http://example.org/stub', version: '1', content: 'not-present' },
        // (a resource for a system a provider gives: the provider's is the one held)
        { resourceType: 'CodeSystem', url: 'http://example.org/listed', version: '2', content: 'complete', concept: [{ code: 'other' }] }]),
      conceptMapProviders: [{ searchConceptMaps: async () => [{ jsonObj: CM }] }]
    };
    view = new TxView({ file: path.join(dir, 'view', 'view.db'), provider: () => provider, log, watchMs: 0 });
    await view.start();
  });

  afterAll(async () => {
    await view.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('built from the provider: files and their maps, resources, listed providers, concept maps', async () => {
    expect(view.state.ready).toBe(false);
    await view.update();
    expect(view.state.problems).toEqual([]);
    expect([view.state.ready, view.state.built, view.state.dropped]).toEqual([true, 5, 0]);
    const store = new CodeSystemStore(view.db);
    const maps = new ConceptMapStore(view.db);
    const lines = await store.lines();
    expect(lines.map(l => [l.uri, l.current_version, Number(l.concept_count)]).sort()).toEqual([
      ['http://example.org/listed', '2', 2], ['http://example.org/res', '1.0.0', 3], ['http://example.org/tree', '', 2], ['http://example.org/v2', '1.0', expect.any(Number)]]);
    const id = (uri) => lines.find(l => l.uri === uri).line_id;
    // searched like any other: by code, and by display
    expect((await store.search(id('http://example.org/res'), 'R1')).map(r => r.code)).toEqual(['R1', 'R1a']);
    expect((await store.search(id('http://example.org/listed'), 'two')).map(r => r.code)).toEqual(['L2']);
    // the listed provider's facts, and the walked hierarchy
    expect((await store.codeDetail(id('http://example.org/listed'), 'L2', null)).facts.inactive).toBe(1);
    expect((await store.codeDetail(id('http://example.org/tree'), 'T1', null)).parents.map(p => p.code)).toEqual(['T']);
    // the resource's map (its sides scoped to the code systems here) and the maps the file defines
    const all = await maps.maps();
    expect(all.map(m => [m.url, m.defined_by_uri]).sort()).toEqual([
      ['http://example.org/cm', null], ['http://example.org/cm/other', 'http://example.org/v2'], ['http://example.org/v2?fhir_cm=A', 'http://example.org/v2']]);
    const used = await maps.codeMappings(id('http://example.org/listed'), 'L1', {});
    expect(used.asTarget.elements.map(e => [e.map_url, e.code])).toEqual([['http://example.org/cm', 'R1']]);
  });

  test('an update builds only what changed, and drops what the provider no longer has', async () => {
    await view.update();
    expect([view.state.built, view.state.dropped, view.state.problems]).toEqual([0, 0, []]);
    // the resource changes, and the concept map goes
    provider.codeSystems = codeSystems([{ ...CS, concept: [...CS.concept, { code: 'R3', display: 'Resource three' }] }]);
    provider.conceptMapProviders = [];
    // and a provider turns up that lists more codes than go to the writer's thread in one message
    const many = Array.from({ length: 12000 }, (x, i) => ({ code: `M${i}`, display: `Many ${i}` }));
    provider.codeSystemFactories.set('http://example.org/many', factory('http://example.org/many', '1', new Listed(many)));
    await view.update();
    expect([view.state.built, view.state.dropped, view.state.problems]).toEqual([2, 2, []]);
    const store = new CodeSystemStore(view.db);
    const lines = await store.lines();
    const line = lines.find(l => l.uri === 'http://example.org/res');
    expect(Number(line.concept_count)).toBe(4);
    const big = lines.find(l => l.uri === 'http://example.org/many');
    expect(Number(big.concept_count)).toBe(12000);
    expect((await store.search(big.line_id, 'M11999')).map(r => r.display)).toEqual(['Many 11999']);
    expect((await new ConceptMapStore(view.db).maps()).map(m => m.url)).not.toContain('http://example.org/cm');
  });

  test('the pages, under the endpoint: building until the first update, then the content, with nothing to upload or propose', async () => {
    const b = new TxContentBrowser(log);
    await b.start({ endpoint: '/tx/r5', file: path.join(dir, 'pages', 'view.db') }, () => provider);
    const real = b.view;
    b.view = { state: { ...real.state, ready: false, step: 'Indexing http://example.org/res|1.0.0', detail: 'Concepts: 3', done: 1, total: 4 } };
    const get = (url) => new Promise((resolve, reject) => {
      const res = { locals: {}, statusCode: 200, req: { url }, status(c) { this.statusCode = c; return this; }, type() { return this; },
        send(body) { resolve({ status: this.statusCode, body }); }, setHeader() {}, getHeader() {} };
      b.router.handle({ method: 'GET', url, headers: {}, query: {} }, res, (e) => (e ? reject(e) : resolve({ status: 0, body: '' })));
    });
    try {
      const building = await get('/');
      expect(building.status).toBe(503);
      expect(building.body).toContain('Building view');
      expect(building.body).toContain('Indexing http://example.org/res|1.0.0 (1 of 4)');
      expect(building.body).toContain('http-equiv="refresh"');
      await real.update();
      b.view = real;
      expect(real.state.ready).toBe(true);
      const home = await get('/');
      expect(home.status).toBe(200);
      expect(home.body).toContain('http://example.org/res');
      // every link is under the endpoint: none to the mappings module's pages
      expect(home.body).not.toContain('"/mappings');
      expect(home.body).toContain('<a href="/tx/r5/browse/maps" style="color: gold">Concept Maps</a>');
      expect(home.body).toContain('href="/tx/r5/browse/assets/mappings.css?v=');
      const line = (await b.store.lines()).find(l => l.uri === 'http://example.org/res');
      expect(home.body).toContain(`href="/tx/r5/browse/cs/${line.line_id}"`);
      const browse = await get(`/cs/${line.line_id}?code=R1`);
      // (the page's script asks for its fragments there)
      expect(browse.body).toContain(`data-line="${line.line_id}" data-base="/tx/r5/browse"`);
      expect(browse.body).toContain('Resource one');
      expect(browse.body).not.toContain('Propose');
      const maps = await get('/maps');
      expect(maps.body).toContain('http://example.org/v2?fhir_cm=A');
      expect(maps.body).not.toContain('"/mappings');
      // (what uploads and proposals use isn't there)
      expect((await get('/upload')).status).toBe(404);
      expect((await get('/proposals')).status).toBe(404);
    } finally {
      b.view = real;
      await b.shutdown();
    }
  });

  test('the tx module starts it (modules.tx.view): for an R5 endpoint, and not on a tx-worker', async () => {
    const TXModule = require('../../../tx/tx');
    const start = async (config, endpoints) => {
      const tx = { endpoints, view: null, log };
      await TXModule.prototype.startView.call(tx, config);
      return tx;
    };
    const r4 = { path: '/tx/r4', fhirVersion: '4.0', provider };
    const r5 = { path: '/tx/r5/', fhirVersion: '5.0', provider };
    const file = path.join(dir, 'tx', 'view.db');
    // off unless it is enabled; and never on a tx-worker
    expect((await start({}, [r5])).view).toBeNull();
    expect((await start({ view: { enabled: true, file }, clusterRole: 'tx-worker' }, [r5])).view).toBeNull();
    await expect(start({ view: { enabled: true, file } }, [r4])).rejects.toThrow('needs an R5 tx endpoint');
    await expect(start({ view: { enabled: true, file, endpoint: '/tx/r4' } }, [r4, r5])).rejects.toThrow('it must be an R5 one');
    await expect(start({ view: { enabled: true, file, endpoint: '/nowhere' } }, [r4, r5])).rejects.toThrow('no tx endpoint there');
    const tx = await start({ view: { enabled: true, file } }, [r4, r5]);
    try {
      expect([tx.viewEndpoint, tx.view.base, tx.view.view.file]).toEqual([r5, '/tx/r5/browse', file]);
      await tx.view.view.update();
      expect((await tx.view.store.lines()).map(l => l.uri)).toContain('http://example.org/v2');
    } finally {
      await tx.view.shutdown();
    }
  });

  test('the status page says what could not be brought in', () => {
    const html = pages.viewStatusPage({ ready: true, failed: null, step: 'Up to date', detail: '', done: 2, total: 2, built: 1, dropped: 0,
      finished: new Date('2026-12-30T01:02:03Z'), problems: ['http://example.org/x|1: A concept has no <code>'] }, '/tx/r5');
    expect(html).toContain('last brought up to date at 2026-12-30 01:02:03 (1 built, 0 dropped)');
    expect(html).toContain('<li>http://example.org/x|1: A concept has no &lt;code&gt;</li>');
  });
});

describe('HGVS: what it can list for an index', () => {
  test('the codes it has been asked about and found valid', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hgvs-index-'));
    const answers = new HGVSAnswers(path.join(dir, 'hgvs-answers.db'));
    try {
      answers.put('NM_000546.6:c.215C>G', true, '');
      answers.put('nonsense', false, 'not HGVS');
      answers.put('NC_000017.11:g.7676154G>C', true, '');
      const p = new HGVSServices(opContext, [], { answers });
      const it = await p.indexIterator();
      const codes = [];
      for (let ctx = await p.nextContext(it); ctx; ctx = await p.nextContext(it)) {
        codes.push(await p.code(ctx));
      }
      expect(codes).toEqual(['NC_000017.11:g.7676154G>C', 'NM_000546.6:c.215C>G']);
      // no answers kept: nothing to list
      const none = new HGVSServices(opContext, [], null);
      expect(await none.nextContext(await none.indexIterator())).toBeNull();
    } finally {
      answers.close();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
