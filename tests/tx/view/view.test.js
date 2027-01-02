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
const { SNOMED_CT_STATEMENT } = require('../../../tx/library/client-statements');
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
  async display(ctx) {
    if (ctx.display === undefined) {
      throw new Error('This code has no description');
    }
    return ctx.display;
  }
  async definition() { return null; }
  async isInactive(ctx) { return !!ctx.inactive; }
}

/** One that also gives a map between its own codes, for the index: each code to the next */
class WithMap extends Listed {
  async indexMaps() {
    const codes = this.codes;
    const elements = async function* () {
      yield codes.slice(0, -1).map((c, i) => ({ code: c.code, display: null, valueSet: null, noMap: false, comment: null,
        targets: [{ code: codes[i + 1].code, display: null, valueSet: null, relationship: 'equivalent', comment: null, attrs: [] }] }));
    };
    return [{ header: { url: 'http://example.org/listed?fhir_cm=next', version: '2', name: 'Next', title: 'Listed: next', status: 'active', publisher: null, description: null,
      sourceScope: null, targetScope: null, resource: '{}' }, attributes: [], counts: null,
    groups: [{ seq: 0, source: { uri: 'http://example.org/listed', version: '2' }, target: { uri: 'http://example.org/listed', version: '2' }, unmapped: null, elements: elements() }] }];
  }
}

/** One that has a hierarchy and no iteratorAll: walked down from its roots */
class Tree extends Listed {
  hasParents() { return true; }
  // (as ICD-11 has: a property the provider reports, and another form of the code to be found by)
  propertyDefinitions() { return [{ code: 'shortCode', uri: 'http://example.org/short', type: 'code', description: 'The short code' }]; }
  async properties(ctx) { return ctx.short ? [{ code: 'shortCode', valueCode: ctx.short }] : []; }
  async indexTerms(ctx) { return ctx.short ? [ctx.short] : []; }
  // (and its designations: the display among them, which isn't one)
  async indexDesignations(ctx) {
    return ctx.short ? [{ language: 'en', use: null, value: ctx.display }, { language: 'fr', use: { system: 'http://example.org/use', code: 'synonym' }, value: 'Dessous autrement' }] : [];
  }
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
  concept: [{ code: 'R1', display: 'Resource one', concept: [{ code: 'R1a', display: 'Resource one a' }] }, { code: 'R2', display: 'Resource two', designation: [{ language: 'de', value: 'Zweite Ressource' }, { value: 'Resource two' }] }] };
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
        ['http://example.org/listed', factory('http://example.org/listed', '2', new WithMap([{ code: 'L1', display: 'Listed one' }, { code: 'L2', display: 'Listed two', inactive: true }]))],
        // (T2: a code its provider can't describe is listed all the same)
        ['http://example.org/tree', factory('http://example.org/tree', '', new Tree([{ code: 'T', display: 'Top' }, { code: 'T1', display: 'Under', parent: 'T', short: 'XA12' }, { code: 'T2' }]))],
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
    expect([view.state.ready, view.state.built, view.state.dropped]).toEqual([true, 6, 0]);
    const store = new CodeSystemStore(view.db);
    const maps = new ConceptMapStore(view.db);
    const lines = await store.lines();
    expect(lines.map(l => [l.uri, l.current_version, Number(l.concept_count)]).sort()).toEqual([
      ['http://example.org/listed', '2', 2], ['http://example.org/res', '1.0.0', 3], ['http://example.org/tree', '', 3], ['http://example.org/v2', '1.0', expect.any(Number)]]);
    const id = (uri) => lines.find(l => l.uri === uri).line_id;
    // searched like any other: by code, and by display
    expect((await store.search(id('http://example.org/res'), 'R1')).map(r => r.code)).toEqual(['R1', 'R1a']);
    expect((await store.search(id('http://example.org/listed'), 'two')).map(r => r.code)).toEqual(['L2']);
    // the listed provider's facts, and the walked hierarchy
    expect((await store.codeDetail(id('http://example.org/listed'), 'L2', null)).facts.inactive).toBe(1);
    expect((await store.codeDetail(id('http://example.org/tree'), 'T1', null)).parents.map(p => p.code)).toEqual(['T']);
    // a listed provider's properties, with what it declares of them; and the other form of a code it is found by:
    // in the search of every code system, and in its own code system's
    const t1 = await store.codeDetail(id('http://example.org/tree'), 'T1', null);
    expect(t1.properties.map(x => [x.property, x.value_type, x.value, x.property_display])).toEqual([['shortCode', 'code', 'XA12', 'The short code']]);
    expect((await store.searchAll('xa12')).map(r => [r.uri, r.code, r.matched])).toEqual([['http://example.org/tree', 'T1', 'XA12']]);
    expect((await store.searchAll('XA')).map(r => r.code)).toEqual(['T1']);
    expect((await store.search(id('http://example.org/tree'), 'XA1')).map(r => [r.code, r.matched])).toEqual([['T1', 'XA12']]);
    // its designations, as the provider gives them (but for the display): shown, and found by
    expect(t1.designations.map(d => [d.language, d.use_system, d.use_code, d.value])).toEqual([['fr', 'http://example.org/use', 'synonym', 'Dessous autrement']]);
    expect((await store.searchAll('autrement')).map(r => [r.code, r.matched])).toEqual([['T1', 'Dessous autrement']]);
    expect((await store.search(id('http://example.org/tree'), 'autrement')).map(r => r.code)).toEqual(['T1']);
    // (kept to the code system searched)
    expect(await store.search(id('http://example.org/res'), 'XA12')).toEqual([]);
    // the resource's map (its sides scoped to the code systems here) and the maps the file defines
    const all = await maps.maps();
    expect(all.map(m => [m.url, m.defined_by_uri]).sort()).toEqual([
      ['http://example.org/cm', null], ['http://example.org/cm/other', 'http://example.org/v2'], ['http://example.org/listed?fhir_cm=next', null],
      ['http://example.org/v2?fhir_cm=A', 'http://example.org/v2']]);
    // (the map a provider gives for the index: between its own codes, in the version listed)
    const own = await maps.codeMappings(id('http://example.org/listed'), 'L1', {});
    expect(own.asSource.elements.map(e => [e.map_url, e.code, e.targets.map(t => t.code)])).toEqual([['http://example.org/listed?fhir_cm=next', 'L1', ['L2']]]);
    const used = await maps.codeMappings(id('http://example.org/listed'), 'L1', {});
    expect(used.asTarget.elements.map(e => [e.map_url, e.code])).toEqual([['http://example.org/cm', 'R1']]);
  });

  test('a search of every code system at once: codes first, then the words of displays, each with its code system and version', async () => {
    const store = new CodeSystemStore(view.db);
    const found = async (text) => (await store.searchAll(text)).map(r => [r.uri, r.code, r.display, r.version]);
    // a code, and the codes that start with it, wherever they are
    expect(await found('R1')).toEqual([['http://example.org/res', 'R1', 'Resource one', '1.0.0'], ['http://example.org/res', 'R1a', 'Resource one a', '1.0.0']]);
    // words of a display, whole or (the last) started, whatever their case; across code systems, the shortest display first
    expect(await found('ONE')).toEqual([['http://example.org/listed', 'L1', 'Listed one', '2'], ['http://example.org/res', 'R1', 'Resource one', '1.0.0'],
      ['http://example.org/res', 'R1a', 'Resource one a', '1.0.0']]);
    expect(await found('one res')).toEqual([['http://example.org/res', 'R1', 'Resource one', '1.0.0'], ['http://example.org/res', 'R1a', 'Resource one a', '1.0.0']]);
    expect(await found('Listed tw')).toEqual([['http://example.org/listed', 'L2', 'Listed two', '2']]);
    // not part of a word; and nothing in the text is the index's query syntax
    expect(await found('isted')).toEqual([]);
    // another designation than the display: found too (after the displays), and which it was; accents don't matter
    expect((await store.searchAll('zweite')).map(r => [r.code, r.display, r.matched])).toEqual([['R2', 'Resource two', 'Zweite Ressource']]);
    // (the designation that is the display is the display's match: once, not twice)
    expect((await store.searchAll('resource two')).map(r => [r.code, r.matched || null])).toEqual([['R2', null]]);
    // whether each is inactive, in its code system's current version: the active ones first,
    expect((await store.searchAll('listed')).map(r => [r.code, r.inactive])).toEqual([['L1', 0], ['L2', 1]]);
    // whatever matched better ('Listed two', inactive, is the shorter display), unless the text is the code itself
    expect((await store.searchAll('two')).map(r => [r.code, r.inactive])).toEqual([['R2', 0], ['L2', 1]]);
    expect((await store.searchAll('L2')).map(r => [r.code, r.inactive])).toEqual([['L2', 1]]);
    expect(await found('one" OR res*')).toEqual([]);
    expect(await found('"')).toEqual([]);
    expect(await found('')).toEqual([]);
    expect(CodeSystemStore.textMatch('heart  failure, un')).toBe('"heart" AND "failure" AND "un"*');
    expect(CodeSystemStore.textMatch('a')).toBeNull();
    // the table: each match's code system (its name) and version, and a link that chooses it
    const line = (await store.lines()).find(l => l.uri === 'http://example.org/res');
    const html = pages.at('/tx/r5/browse').searchAllFragment(await store.searchAll('one res'), { q: 'one res', line: String(line.line_id), code: 'R1a' }, 200);
    expect(html).toContain('<th>Code</th><th>Display</th><th>Code System</th><th>Version</th>');
    expect(html).toContain(`<tr data-line="${line.line_id}" data-code="R1a" class="mappings-active">`);
    expect(html).toContain(`<a class="cs-code-link" data-line="${line.line_id}" data-code="R1" href="/tx/r5/browse/search?q=one%20res&amp;line=${line.line_id}&amp;code=R1">`);
    expect(html).toContain('<td title="http://example.org/res">http://example.org/res</td><td>1.0.0</td>');
    // an inactive code is greyed (its row says so); one found by a designation shows it
    const listed = pages.searchAllFragment(await store.searchAll('listed'), { q: 'listed' }, 200);
    expect(listed).toContain('data-code="L2" class="mappings-inactive" title="Inactive">');
    expect(listed).toContain('data-code="L1">');
    expect(pages.searchAllFragment(await store.searchAll('zweite'), { q: 'zweite' }, 200)).toContain('<td>Resource two<div class="mappings-hint">Zweite Ressource</div></td>');
    // a SNOMED CT version: the edition's short code and the date, not the URI
    expect(pages.searchAllFragment([{ line_id: 9, code: '1', display: 'x', uri: 'http://snomed.info/sct', edition: '900000000000207008', title: 'SNOMED CT',
      version: 'http://snomed.info/sct/900000000000207008/version/20260701' }], { q: 'x' }, 200)).toContain('<span class="mappings-abbr">[intl]</span>/20260701</span></td>');
  });

  test('an update builds only what changed, and drops what the provider no longer has', async () => {
    await view.update();
    expect([view.state.built, view.state.dropped, view.state.problems]).toEqual([0, 0, []]);
    // a resource that is different under the same version is as it was: content doesn't change without a version change
    provider.codeSystems = codeSystems([{ ...CS, concept: [...CS.concept, { code: 'R3', display: 'Resource three' }] }]);
    await view.update();
    expect([view.state.built, view.state.dropped, view.state.problems]).toEqual([0, 0, []]);
    // the resource has a new version, and the concept map goes
    provider.codeSystems = codeSystems([{ ...CS, version: '1.1.0', concept: [...CS.concept, { code: 'R3', display: 'Resource three' }] }]);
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
    // the version that went took its designations' index with it: the new one's is found, once
    expect((await store.searchAll('zweite')).map(r => [r.code, r.matched])).toEqual([['R2', 'Zweite Ressource']]);
    expect((await store.search(big.line_id, 'M11999')).map(r => r.display)).toEqual(['Many 11999']);
    expect((await new ConceptMapStore(view.db).maps()).map(m => m.url)).not.toContain('http://example.org/cm');
  });

  test('a provider\'s codes are gone through again when its version changes, or what it says besides: not otherwise', async () => {
    const codes = [{ code: 'K1', display: 'Known one' }];
    let key = null;
    let listings = 0;
    class Counted extends Listed {
      async indexKey() { return key; }
      async display(ctx) { listings++; return super.display(ctx); }
    }
    let version = '1';
    provider.codeSystemFactories.set('http://example.org/known', { system: () => 'http://example.org/known', version: () => version, name: () => 'Known', build: async () => new Counted(codes) });
    const store = new CodeSystemStore(view.db);
    const count = async () => Number((await store.lines()).find(l => l.uri === 'http://example.org/known').concept_count);
    await view.update();
    expect([view.state.built, await count(), listings]).toEqual([1, 1, 1]);
    // more codes, the same version: as it was, and its codes aren't read
    codes.push({ code: 'K2', display: 'Known two' });
    await view.update();
    expect([view.state.built, await count(), listings]).toEqual([0, 1, 1]);
    // the provider says its content has changed (HGVS: how many codes it knows)
    key = '2';
    await view.update();
    expect([view.state.built, view.state.dropped, await count()]).toEqual([1, 1, 2]);
    // and a new version
    codes.push({ code: 'K3', display: 'Known three' });
    version = '2';
    await view.update();
    expect([view.state.built, view.state.dropped, view.state.problems]).toEqual([1, 1, []]);
    expect((await store.search((await store.lines()).find(l => l.uri === 'http://example.org/known').line_id, 'K3')).map(r => r.display)).toEqual(['Known three']);
  });

  test('what the status page says of a failure names files, not the server\'s folders', () => {
    const { publicText } = require('../../../tx/view/view');
    expect(publicText("A code system provider can't be read: ENOENT: no such file or directory, stat '/var/lib/fhirsmith/terminology/x.db'"))
      .toBe("A code system provider can't be read: ENOENT: no such file or directory, stat '\u2026/x.db'");
    expect(publicText('unable to open C:\\data\\tx\\view.db (14)')).toBe('unable to open \u2026/view.db (14)');
    expect(publicText('/data/tx-view/view.db is locked')).toBe('\u2026/view.db is locked');
    // (URLs and what isn't a path are as they were)
    expect(publicText('http://example.org/cs/x|1.0: A concept has no code / display')).toBe('http://example.org/cs/x|1.0: A concept has no code / display');
    expect(publicText('Value sets: /ValueSet is not a URL')).toBe('Value sets: /ValueSet is not a URL');
  });

  test('the pages, under the endpoint: building until the first update, then the content, with nothing to upload or propose', async () => {
    const b = new TxContentBrowser(log);
    provider.codeSystemFactories.get('http://example.org/listed').clientStatement = () => 'Listed & licensed: use needs a licence.';
    provider.codeSystemFactories.get('http://example.org/listed').id = () => 'listed/2';
    await b.start({ endpoint: '/tx/r5', file: path.join(dir, 'pages', 'view.db') }, () => provider);
    const real = b.view;
    b.view = { state: { ...real.state, ready: false, step: 'Indexing http://example.org/res|1.0.0', detail: 'Concepts: 3', done: 1, total: 4 } };
    const get = (url) => new Promise((resolve, reject) => {
      const res = { locals: {}, statusCode: 200, req: { url }, status(c) { this.statusCode = c; return this; }, type() { return this; },
        send(body) { resolve({ status: this.statusCode, body }); }, setHeader() {}, getHeader() {} };
      b.router.handle({ method: 'GET', url, headers: {}, query: Object.fromEntries(new URL(url, 'http://localhost').searchParams) }, res, (e) => (e ? reject(e) : resolve({ status: 0, body: '' })));
    });
    try {
      const building = await get('/');
      expect(building.status).toBe(503);
      expect(building.body).toContain('<b>Indexing terminology content for use.</b>');
      expect(building.body).toContain('Indexing Terminology Content for Use </h2>');
      expect(building.body).toContain('Indexing http://example.org/res|1.0.0 (1 of 4)');
      expect(building.body).toContain('http-equiv="refresh"');
      await real.update();
      b.view = real;
      expect(real.state.ready).toBe(true);
      const home = await get('/');
      expect(home.status).toBe(200);
      expect(home.body).toContain('http://example.org/res');
      // one column of versions, the latest first
      // (and no column for Manage, which nobody here can)
      expect(home.body).toContain('<th>URL</th><th>Versions</th><th>Content</th><th>Codes</th><th>Maps from</th><th>Maps to</th><th>Maps both</th><th>Value sets</th>');
      // what its resource says of its content; a terminology file or a provider that lists its codes has it all
      const contents = Object.fromEntries((await b.store.lines()).map(l => [l.uri, [l.content, pages.lineContent(l)]]));
      expect(contents['http://example.org/res']).toEqual(['complete', 'complete']);
      expect(contents['http://example.org/listed']).toEqual(['complete', 'complete']);
      expect(contents['http://example.org/v2'][1]).toBe('complete');
      expect(pages.lineContent({ current_version_id: 1, content: 'fragment' })).toBe('fragment');
      expect(pages.lineContent({ current_version_id: 1, content: 'not-present' })).toBe('complete');
      expect(pages.homePage([{ line_id: 1, uri: 'http://example.org/x', current_version_id: 1, content: 'fragment' }], { isManagerOf: () => true }))
        .toContain('<td>fragment</td>');
      // the URL of a code system, a value set and a concept map can be copied
      const COPY = (url) => `<code>${url}</code> <button type="button" class="mappings-copy" data-copy="${url}"`;
      expect((await get(`/cs/${(await b.store.lines()).find(l => l.uri === 'http://example.org/res').line_id}`)).body).toContain(COPY('http://example.org/res'));
      expect((await get(`/maps/${(await b.maps.maps())[0].map_id}`)).body).toContain(COPY((await b.maps.maps())[0].url));
      expect(pages.valueSetPage({ url: 'http://example.org/vs/a"b', systems: [], imports: [], uses: [], used_by: [], maps: [] }, { lines: new Map() }))
        .toContain('data-copy="http://example.org/vs/a&quot;b"');
      expect((await b.store.lines()).find(l => l.uri === 'http://example.org/res').versions).toEqual(['1.1.0']);
      expect(pages.homePage([{ line_id: 1, uri: 'http://example.org/x', versions: ['2.0.0', '1.0.0'], current_version: '2.0.0' }], { isManagerOf: () => false }))
        .toContain('<td>2.0.0, 1.0.0</td>');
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
      // the hierarchy is under the details, as the maps are: not a tab
      expect(browse.body).not.toContain('data-tab="relationships"');
      expect(browse.body).toContain('<h4 class="mappings-maps-title">Parents <span class="mappings-count">0</span></h4><p class="mappings-hint">None.</p>' +
        '<h4 class="mappings-maps-title">Children <span class="mappings-count">1</span></h4><ul class="mappings-rel-list"><li>');
      expect(browse.body.indexOf('>Children <')).toBeLessThan(browse.body.indexOf('Maps from this code'));
      // its search says what it searches, beside a link to the search of every code system
      expect(browse.body).toContain('<div class="mappings-search-head"><b>Search Code System</b> <a href="/tx/r5/browse/search">Search All</a></div>');
      // (a code with neither has neither section)
      expect((await get(`/cs/${line.line_id}?code=R2`)).body).not.toContain('>Parents <');
      // the search of every code system: in the menu; its matches, and the code chosen, whose code system the match gives
      expect(home.body).toContain('<a href="/tx/r5/browse/search" style="color: gold">Search</a>');
      const search = await get(`/search?q=resource&line=${line.line_id}&code=R2`);
      expect(search.body).toContain('<div class="mappings-browser mappings-browser-all" data-mode="all" data-base="/tx/r5/browse">');
      expect(search.body).toContain(`<tr data-line="${line.line_id}" data-code="R2" class="mappings-active">`);
      expect(search.body).toContain('Resource two');
      expect(search.body).toContain('Search All Code Systems </h2>');
      expect(search.body).toContain('<div class="mappings-search-head"><b>Search All Code Systems</b> <a href="/tx/r5/browse">Code System List</a></div>');
      const results = await get('/search/results?q=resource');
      expect(results.body.startsWith('<table')).toBe(true);
      expect((await get('/search?q=resource&line=999&code=R2')).body).toContain('No such code system');
      const maps = await get('/maps');
      expect(maps.body).toContain('http://example.org/v2?fhir_cm=A');
      expect(maps.body).not.toContain('"/mappings');
      // a code system whose provider has a statement for the client (a licence notice): on every
      // page, and part of a page, that shows its concepts, and not on the others
      const listed = (await b.store.lines()).find(l => l.uri === 'http://example.org/listed');
      const NOTICE = 'Listed &amp; licensed: use needs a licence.';
      expect(b.statementFor('http://example.org/listed')).toBe('Listed & licensed: use needs a licence.');
      expect(b.statementFor('http://example.org/res')).toBeNull();
      // (one the server knows the statement of, whoever provides it)
      expect(b.statementFor('http://snomed.info/sct')).toBe(SNOMED_CT_STATEMENT);
      expect(home.body).not.toContain('copyright-statement');
      expect(maps.body).not.toContain('copyright-statement');
      expect((await get(`/cs/${listed.line_id}`)).body).toContain(NOTICE);
      expect((await get(`/cs/${listed.line_id}/code?code=L1`)).body).toContain(NOTICE);
      // (a code of another code system, with a mapping to one of its codes; and one with none)
      expect(browse.body).not.toContain('copyright-statement');
      const shown = b.pagesThere;
      b.pagesThere = { ...shown, detailFragment: () => '' };
      expect(b.detailHtml(line, { mappings: { asSource: { elements: [{ source_uri: line.uri, target_uri: listed.uri }, { source_uri: line.uri, target_uri: listed.uri }] }, asTarget: { elements: [] } } }, {})
        .split(NOTICE).length).toBe(2);
      b.pagesThere = shown;
      expect((await get(`/cs/${line.line_id}?code=R2`)).body).not.toContain('copyright-statement');
      expect(search.body).not.toContain('copyright-statement');
      expect((await get('/search?q=listed')).body).toContain(NOTICE);
      expect((await get('/search/results?q=listed')).body).toContain(NOTICE);
      expect((await get('/search/results?q=')).body).not.toContain('copyright-statement');
      const cm = (await b.maps.maps()).find(m => m.url === 'http://example.org/listed?fhir_cm=next');
      expect((await get(`/maps/${cm.map_id}`)).body).toContain(NOTICE);
      // the endpoint's operations on a code system: a provider's under the id the endpoint gives it, a resource's under its own
      const OPS = '<a href="/tx/r5/CodeSystem/x-listed%2F2?_format=html/ops"';
      expect(home.body).toContain(`${OPS}>Operations</a></td>`);
      expect(home.body).toContain('<th>Value sets</th><th data-nosort></th></tr>');
      expect((await get(`/cs/${listed.line_id}`)).body).toContain(OPS);
      expect(b.operationsUrl(listed, '1')).toBeNull();
      const held = provider.codeSystems.get('http://example.org/res').jsonObj;
      expect(b.operationsUrl({ uri: held.url, current_version: held.version })).toBe(held.id ? `/tx/r5/CodeSystem/${held.id}?_format=html/ops` : null);
      held.id = 'pfx-res';
      expect(b.operationsUrl({ uri: held.url, current_version: held.version })).toBe('/tx/r5/CodeSystem/pfx-res?_format=html/ops');
      expect(b.operationsUrl({ uri: held.url, current_version: 'other' })).toBeNull();
      delete held.id;
      // (what uploads and proposals use isn't there)
      expect((await get('/upload')).status).toBe(404);
      expect((await get('/proposals')).status).toBe(404);
    } finally {
      b.view = real;
      await b.shutdown();
    }
  });

  test("the endpoints' own pages have Browse in their menu, when there is a view", () => {
    const txHtml = require('../../../tx/tx-html');
    txHtml.loadTemplate();
    const page = () => txHtml.TxHtmlRenderer.prototype.renderPage.call({}, 'Title', '<p>content</p>', { path: '/tx/r4', fhirVersion: '4.0' }, NaN);
    try {
      expect(page()).not.toContain('>Browse</a>');
      txHtml.setBrowsePath('/tx/r5/browse');
      expect(page()).toContain('<a href="/tx/r5/browse" style="color: gold">Browse</a>');
      expect(page()).not.toContain('[%browse-link%]');
    } finally {
      txHtml.setBrowsePath(null);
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

  test('a code with many children: the first 20 listed, the rest folded away, and how many there are when the store gave only some', () => {
    const children = Array.from({ length: 500 }, (x, i) => ({ code: `C${i}`, display: `Child ${i}` }));
    const d = { line: { line_id: 1, current_version_id: 1 }, code: { code: 'P', display: 'Parent' }, version: { version_id: 1, version: '1', is_a: 1 },
      facts: { display: 'Parent' }, parents: [], children, childCount: 30123, properties: [], designations: [], versions: [], descendantCount: 40000, ancestorCount: 0 };
    const html = pages.detailFragment(d, { relationshipsBelow: true });
    expect(html).toContain('Children <span class="mappings-count">30,123</span>');
    expect(html.split('<details class="mappings-rel-more"><summary>480 more</summary>')[0].split('class="cs-code-link"').length - 1).toBe(20);
    expect(html.split('class="cs-code-link"').length - 1).toBe(500);
    expect(html).toContain('The first 500 of 30,123, in code order: use Descendants, above, to search them all.');
    // a short list isn't folded
    expect(pages.detailFragment({ ...d, children: children.slice(0, 20), childCount: 20 }, { relationshipsBelow: true })).not.toContain('<details');
  });

  test('the status page says what could not be brought in', () => {
    const html = pages.viewStatusPage({ ready: true, failed: null, step: 'Up to date', detail: '', done: 2, total: 2, built: 1, dropped: 0,
      finished: new Date('2026-12-30T01:02:03Z'), problems: ['http://example.org/x|1: A concept has no <code>'] }, '/tx/r5');
    expect(html).toContain('last brought up to date at 2026-12-30 01:02:03 (1 built, 0 dropped)');
    expect(html).toContain('<li>http://example.org/x|1: A concept has no &lt;code&gt;</li>');
  });
});

describe('the view: value sets', () => {
  const vs = (id, extra) => ({ sourcePackage: 'example.pkg#1.0.0', jsonObj: { resourceType: 'ValueSet', id: `ex-${id}`, url: `http://example.org/vs/${id}`, version: '1.0.0', name: `VS${id}`, title: `Value set ${id}`, status: 'active', ...extra } });
  const include = (...list) => ({ compose: { include: list } });
  // leaf names the code system; middle includes leaf; top includes middle (by a versioned canonical) and one that isn't here; loop and back include each other
  const SETS = () => [
    vs('leaf', include({ system: 'http://example.org/res', concept: [{ code: 'R1' }] })),
    vs('middle', include({ valueSet: ['http://example.org/vs/leaf'] }, { system: 'http://example.org/other' })),
    vs('top', { title: 'The 100% top_set', ...include({ valueSet: ['http://example.org/vs/middle|1.0.0', 'http://example.org/vs/elsewhere'] }) }),
    vs('loop', include({ valueSet: ['http://example.org/vs/back'] })),
    vs('back', include({ valueSet: ['http://example.org/vs/loop'] })),
    vs('expanded', { expansion: { contains: [{ system: 'http://example.org/res', code: 'R1', contains: [{ system: 'http://example.org/deep', code: 'D' }] }] } }),
    { jsonObj: { resourceType: 'ValueSet', name: 'NoUrl' } }
  ];
  const SCOPED = { ...CM, url: 'http://example.org/scoped', sourceScopeCanonical: 'http://example.org/vs/leaf|1.0.0', targetScopeCanonical: 'http://example.org/vs/nowhere' };
  let dir;
  let b;
  let provider;
  let sets;
  let signature = 'a';
  let hits = 0;

  const get = (url) => new Promise((resolve, reject) => {
    const res = { locals: {}, statusCode: 200, req: { url }, status(c) { this.statusCode = c; return this; }, type() { return this; },
      send(body) { resolve({ status: this.statusCode, body }); }, setHeader() {}, getHeader() {} };
    b.router.handle({ method: 'GET', url, headers: {}, query: Object.fromEntries(new URL(url, 'http://localhost').searchParams) }, res, (e) => (e ? reject(e) : resolve({ status: 0, body: '' })));
  });

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'view-vs-'));
    sets = SETS();
    provider = {
      i18n, codeSystemFactories: new Map(), codeSystems: codeSystems([CS]),
      conceptMapProviders: [{ searchConceptMaps: async () => [{ jsonObj: SCOPED }] }],
      valueSetProviders: [
        { scanSignature: async () => signature, scanAllValueSets: async (fn) => { for (const v of sets) { await fn(v); } } },
        // (a URL the first provider has: the first one's is the one held)
        { scanAllValueSets: async (fn) => fn(vs('leaf', { title: 'Another leaf' })) }
      ]
    };
    b = new TxContentBrowser(log, () => hits++);
    await b.start({ endpoint: '/tx/r5', file: path.join(dir, 'view.db') }, () => provider);
    // (the page that says the content is being indexed isn't a hit)
    expect((await get('/vs')).status).toBe(503);
    expect(hits).toBe(0);
    await b.view.update();
    await get('/vs');
    await new Promise(resolve => setImmediate(resolve));
    expect(hits).toBe(1);
  });

  afterAll(async () => {
    await b.shutdown();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const urls = (result) => result.rows.map(r => r.url.substring('http://example.org/vs/'.length));

  test('indexed with the code systems they name and the closure of what they include', async () => {
    expect(b.view.state.problems).toEqual([]);
    const store = b.valueSets;
    expect(await store.count()).toBe(6);
    const all = await store.list();
    expect(all.total).toBe(6);
    expect(all.rows.find(r => r.url.endsWith('/leaf'))).toMatchObject({ title: 'Value set leaf', res_id: 'ex-leaf', version: '1.0.0', source: 'example.pkg#1.0.0', systems: ['http://example.org/res'], used_by: 2 });
    expect(all.rows.find(r => r.url.endsWith('/expanded')).systems).toEqual(['http://example.org/deep', 'http://example.org/res']);
    // by code system: those that name it, and those that include one that does, at any depth
    expect(urls(await store.list({ system: 'http://example.org/res' })).sort()).toEqual(['expanded', 'leaf', 'middle', 'top']);
    expect(urls(await store.list({ system: 'http://example.org/other' })).sort()).toEqual(['middle', 'top']);
    // by value set, both ways; a cycle ends where it began
    const id = async (name) => (await store.byUrl([`http://example.org/vs/${name}`])).get(`http://example.org/vs/${name}`).vs_id;
    expect(urls(await store.list({ uses: await id('leaf') })).sort()).toEqual(['middle', 'top']);
    expect(urls(await store.list({ usedBy: await id('top') })).sort()).toEqual(['leaf', 'middle']);
    expect(urls(await store.list({ uses: await id('loop') }))).toEqual(['back']);
    // words of the title, name or URL, any case; LIKE's own characters are taken as they are
    expect(urls(await store.list({ q: 'SET top' }))).toEqual(['top']);
    expect(urls(await store.list({ q: '100%' }))).toEqual(['top']);
    expect(urls(await store.list({ q: 'top_set' }))).toEqual(['top']);
    expect(urls(await store.list({ q: '%' }))).toEqual(['top']);
    // -word: without it, in any of them (one with no title is without it too); and the source counts
    expect(urls(await store.list({ q: '-set' }))).toEqual([]);
    expect(urls(await store.list({ q: 'value -top -LEAF -loop -back' })).sort()).toEqual(['expanded', 'middle']);
    expect(urls(await store.list({ q: 'example.pkg' })).length).toBe(6);
    expect(urls(await store.list({ q: '-example.pkg' }))).toEqual([]);
    expect(urls(await store.list({ q: '-' })).length).toBe(0);
    // a word the lists contract a URL to is in the URLs that start that way
    expect(pages.contractionPrefixes('[VSAC]')).toEqual(['http://cts.nlm.nih.gov/fhir/ValueSet']);
    expect(pages.contractionPrefixes('tho').length).toBeGreaterThan(1);
    expect(pages.contractionPrefixes('')).toEqual([]);
    const ex = (w) => (w === 'zz' ? ['http://example.org/vs/l', 'http://example.org/vs/100%'] : []);
    expect(urls(await store.list({ q: 'zz', prefixes: ex })).sort()).toEqual(['leaf', 'loop']);
    expect(urls(await store.list({ q: '-zz', prefixes: ex })).sort()).toEqual(['back', 'expanded', 'middle', 'top']);
    expect((await store.list({ limit: 2, offset: 4 })).rows.length).toBe(2);
    const top = await store.detail(await id('top'));
    expect(top.systems).toEqual([{ uri: 'http://example.org/other', direct: false, versions: [] }, { uri: 'http://example.org/res', direct: false, versions: [] }]);
    expect(top.imports.map(i => [i.url, !!i.held])).toEqual([['http://example.org/vs/elsewhere', false], ['http://example.org/vs/middle', true]]);
    expect([top.uses, top.used_by]).toEqual([2, 0]);
    expect((await store.detail(await id('leaf'))).maps.map(m => [m.url, m.side])).toEqual([['http://example.org/scoped', 'source']]);
    // (by the code systems that are held: the others have no page to say it on)
    expect([...await store.systemCounts()]).toEqual([[(await b.store.lines()).find(l => l.uri === 'http://example.org/res').line_id, { total: 4, named: 0 }]]);
  });

  test('the pages: the list and its filters, a value set, and the links to them from code systems and concept maps', async () => {
    const store = b.valueSets;
    const id = async (name) => (await store.byUrl([`http://example.org/vs/${name}`])).get(`http://example.org/vs/${name}`).vs_id;
    const line = (await b.store.lines()).find(l => l.uri === 'http://example.org/res');
    const home = await get('/');
    expect(home.body).toContain('<a href="/tx/r5/browse/vs" style="color: gold">Value Sets</a>');
    expect(home.body).toContain('<a href="/tx/r5/browse/vs?system=http%3A%2F%2Fexample.org%2Fres">4</a>');
    expect((await get(`/cs/${line.line_id}`)).body).toContain('<a href="/tx/r5/browse/vs?system=http%3A%2F%2Fexample.org%2Fres" title="Value sets that name this code system, or include a value set that does">4 value sets</a>');
    const list = await get('/vs');
    expect(list.status).toBe(200);
    expect(list.body).toContain('6 value sets');
    expect(list.body).toContain(`<a href="/tx/r5/browse/vs/${await id('leaf')}" title="http://example.org/vs/leaf">Value set leaf</a>`);
    // the code system it names, to its page here; how many depend on it, to them; and the endpoint's page for it
    expect(list.body).toContain(`<a href="/tx/r5/browse/cs/${line.line_id}" title="http://example.org/res">`);
    expect(list.body).toContain(`<a href="/tx/r5/browse/vs?uses=${await id('leaf')}">2</a>`);
    expect(list.body).toContain('<a href="/tx/r5/ValueSet/ex-leaf">Operations</a>');
    expect(list.body).toContain('The 100% top_set');
    const bySystem = await get('/vs?system=http%3A%2F%2Fexample.org%2Fother&q=value');
    expect(bySystem.body).toContain('1 value set<');
    expect(bySystem.body).toContain('<input type="hidden" name="system" value="http://example.org/other">');
    expect(bySystem.body).toContain('Value set middle');
    expect(bySystem.body).not.toContain('Value set leaf');
    const uses = await get(`/vs?uses=${await id('leaf')}`);
    expect(uses.body).toContain(`The value sets that depend on <a href="/tx/r5/browse/vs/${await id('leaf')}">Value set leaf</a>`);
    expect(uses.body).toContain('2 value sets');
    expect((await get('/vs?uses=99999')).status).toBe(404);
    expect((await get('/vs?uses=x')).status).toBe(404);
    expect((await get('/vs?q=%3Cscript%3E')).body).not.toContain('<script>');
    const page = await get(`/vs/${await id('top')}`);
    expect(page.body).toContain('The 100% top_set </h2>');
    expect(page.body).toContain('<a class="btn btn-primary btn-sm" href="/tx/r5/ValueSet/ex-top">Definition, expansion and operations</a>');
    expect(page.body).toContain(`<li><a href="/tx/r5/browse/vs/${await id('middle')}">Value set middle</a>`);
    expect(page.body).toContain('<span class="mappings-hint">not on this server</span>');
    expect(page.body).toContain(`<a href="/tx/r5/browse/vs?usedby=${await id('top')}">All 2 value sets it depends on</a>`);
    expect(page.body).toContain('through a value set it includes');
    expect((await get('/vs/99999')).status).toBe(404);
    expect((await get('/vs/abc')).status).toBe(404);
    // a concept map's scopes: to the value set, where it is here; and back, from the value set
    const map = (await b.maps.maps()).find(m => m.url === 'http://example.org/scoped');
    const mapPage = await get(`/maps/${map.map_id}`);
    expect(mapPage.body).toContain(`Source value set: <a href="/tx/r5/browse/vs/${await id('leaf')}">Value set leaf</a>`);
    expect(mapPage.body).toContain('Target value set: <code>http://example.org/vs/nowhere</code> <span class="mappings-hint">not on this server</span>');
    expect((await get(`/vs/${await id('leaf')}`)).body).toContain(`<a href="/tx/r5/browse/maps/${map.map_id}" title="http://example.org/scoped">`);
  });

  test('the well known beginnings of value set URLs are contracted', () => {
    const shown = (url) => pages.contractedUrl(url).replace(/<[^>]*>/g, '');
    expect(shown('http://terminology.hl7.org/ValueSet/v3-ActCode')).toBe('[THO]/v3-ActCode');
    expect(shown('http://cts.nlm.nih.gov/fhir/ValueSet/2.16.840.1.113883.3.464.1003.101.12.1001')).toBe('[VSAC]/2.16.840.1.113883.3.464.1003.101.12.1001');
    expect(shown('http://hl7.org/fhir/ValueSet/administrative-gender')).toBe('[FHIR]/administrative-gender');
    expect(shown('http://dicom.nema.org/medical/dicom/current/output/chtml/part16/sect_CID_29.html')).toBe('[DICOM]/sect_CID_29.html');
    expect(shown('http://phinvads.cdc.gov/fhir/ValueSet/2.16.840.1.114222.4.11.1066')).toBe('[CDC]/2.16.840.1.114222.4.11.1066');
    expect(shown('http://hl7.org/fhir/uv/ips/ValueSet/allergies-intolerances-uv-ips')).toBe('[IPS]/allergies-intolerances-uv-ips');
    // (a beginning only stands for whole path segments)
    expect(shown('http://hl7.org/fhir/ValueSets/x')).toBe('[FHIR]/ValueSets/x');
    expect(shown('http://ihe.net/fhir/ihe.formatcode.fhir/CodeSystem/formatcode')).toBe('[IHE]/formatcode');
    expect(shown('http://id.who.int/icd/release/11/mms')).toBe('[WHO/ICD]/release/11/mms');
    expect(shown('http://id.who.int/icd10')).toBe('http://id.who.int/icd10');
    expect(shown('http://hl7.org/fhir/us/core/CodeSystem/condition-category')).toBe('[FHIR/US-core]/condition-category');
  });

  test('a view built before there were value sets gets their tables, and keeps what it has', async () => {
    const { MappingsSqliteDatabase } = require('../../../tx/view/db-sqlite');
    const { migrate } = require('../../../tx/view/schema-sqlite');
    const db = new MappingsSqliteDatabase(path.join(dir, 'old', 'view.db'));
    await db.open();
    try {
      expect(await migrate(db)).toBe(true);
      await db.write(async (q) => {
        for (const table of ['code_text_vocab', 'designation_text_vocab', 'vs_closure', 'vs_import', 'vs_system', 'value_set']) {
          await q.run(`DROP TABLE ${table}`);
        }
        await q.run('UPDATE schema_info SET version = 4');
        await q.run("INSERT INTO cs_line (uri, created) VALUES ('http://example.org/kept', '2026-12-31')");
      });
      expect(await migrate(db)).toBe(false);
      expect(await new (require('../../../tx/view/vs-store').ValueSetStore)(db).count()).toBe(0);
      expect(await db.read(q => q.all('SELECT term FROM code_text_vocab'))).toEqual([]);
      expect((await db.read(q => q.all('SELECT uri FROM cs_line'))).map(r => r.uri)).toEqual(['http://example.org/kept']);
      expect(await migrate(db)).toBe(false);
      // a view whose value sets had no versions for their code systems: they are gone through again
      await db.write(async (q) => {
        await q.run('DROP TABLE vs_system');
        await q.run('CREATE TABLE vs_system (vs_id INTEGER NOT NULL, uri TEXT NOT NULL, PRIMARY KEY (vs_id, uri)) WITHOUT ROWID');
        await q.run("INSERT INTO value_set (url, sync_key) VALUES ('http://example.org/vs/old', 'k')");
        await q.run("INSERT INTO vs_system (vs_id, uri) VALUES (1, 'http://snomed.info/sct')");
        await q.run('UPDATE schema_info SET version = 6');
      });
      expect(await migrate(db)).toBe(false);
      expect(await db.read(q => q.all('SELECT url, sync_key FROM value_set'))).toEqual([{ url: 'http://example.org/vs/old', sync_key: '' }]);
      expect(await db.read(q => q.all('SELECT vs_id, uri, version, edition FROM vs_system'))).toEqual([]);
      expect((await db.read(q => q.all('SELECT uri FROM cs_line'))).map(r => r.uri)).toEqual(['http://example.org/kept']);
      // (any older one is made again)
      await db.write(q => q.run('UPDATE schema_info SET version = 3'));
      expect(await migrate(db)).toBe(true);
      expect(await db.read(q => q.all('SELECT uri FROM cs_line'))).toEqual([]);
    } finally {
      await db.close();
    }
  });

  test('SNOMED CT: a value set depends on the edition whose version it names, and on every edition when it names none', async () => {
    const { MappingsSqliteDatabase } = require('../../../tx/view/db-sqlite');
    const { migrate } = require('../../../tx/view/schema-sqlite');
    const { ValueSetStore } = require('../../../tx/view/vs-store');
    const { extractValueSet } = require('../../../tx/view/vs-content');
    const SCT = 'http://snomed.info/sct';
    const [INT, AU, US] = ['900000000000207008', '32506021000036107', '731000124108'];
    const db = new MappingsSqliteDatabase(path.join(dir, 'editions', 'view.db'));
    await db.open();
    try {
      await migrate(db);
      await db.write(async (q) => {
        for (const [uri, edition] of [[SCT, INT], [SCT, AU], [SCT, US], ['http://loinc.org', '']]) {
          await q.run("INSERT INTO cs_line (uri, edition, created) VALUES (?, ?, '2027-01-02')", [uri, edition]);
        }
      });
      const lines = Object.fromEntries((await db.read(q => q.all('SELECT line_id, uri, edition FROM cs_line'))).map(l => [l.edition || l.uri, l.line_id]));
      // an edition whose file was imported before it had a name gets it; a title of its own is kept
      const { CodeSystemStore: Store } = require('../../../tx/view/cs-store');
      await db.write(async (q) => {
        await q.run("INSERT INTO cs_line (uri, edition, title, created) VALUES (?, '11010000107', 'SNOMED CT edition 11010000107', '2027-01-02')", [SCT]);
        await q.run("UPDATE cs_line SET title = 'Our own name' WHERE edition = ?", [AU]);
      });
      expect(await new Store(db).nameEditions()).toBe(3);
      expect(Object.fromEntries((await db.read(q => q.all("SELECT edition, title FROM cs_line WHERE edition <> ''"))).map(l => [l.edition, l.title]))).toEqual({
        [INT]: 'SNOMED CT International Edition', [AU]: 'Our own name', [US]: 'SNOMED CT US Edition', '11010000107': 'SNOMED CT LOINC Module' });
      expect(await new Store(db).nameEditions()).toBe(0);
      const sets = [
        vs('any', include({ system: SCT })),
        vs('au', include({ system: SCT, version: `${SCT}/${AU}` })),
        vs('au-dated', include({ system: SCT, version: `${SCT}/${AU}/version/20261231` })),
        vs('int', include({ system: SCT, version: `${SCT}/${INT}/version/20270101` }, { system: 'http://loinc.org', version: '2.81' })),
        // through one it includes; and both an edition and none: any
        vs('over-au', include({ valueSet: ['http://example.org/vs/au'] })),
        vs('both', include({ system: SCT, version: `${SCT}/${US}` }, { system: SCT })),
        vs('expanded-us', { expansion: { contains: [{ system: SCT, version: `${SCT}/${US}/version/20260901`, code: '1' }] } })
      ].map(v => ({ ...extractValueSet(v), key: 'k' }));
      expect(sets[3].systems).toEqual([{ uri: 'http://loinc.org', version: '2.81' }, { uri: SCT, version: `${SCT}/${INT}/version/20270101` }]);
      expect(extractValueSet(vs('long', include({ system: SCT, version: 'v'.repeat(201) }))).systems).toEqual([{ uri: SCT, version: '' }]);
      const store = new ValueSetStore(db);
      await store.save(sets);
      await store.buildClosure();
      const counts = await store.systemCounts();
      // (named: by a version of the edition; the rest name SNOMED CT with no version, which is any edition)
      expect([counts.get(lines[INT]), counts.get(lines[AU]), counts.get(lines[US]), counts.get(lines['http://loinc.org'])]).toEqual([
        { total: 3, named: 1 }, { total: 5, named: 3 }, { total: 3, named: 2 }, { total: 1, named: 0 }]);
      expect(urls(await store.list({ system: SCT, edition: AU, named: true })).sort()).toEqual(['au', 'au-dated', 'over-au']);
      expect(urls(await store.list({ system: SCT, edition: US, named: true })).sort()).toEqual(['both', 'expanded-us']);
      expect(urls(await store.list({ system: SCT, named: true })).length).toBe(7);
      const names = async (options) => urls(await store.list(options)).sort();
      expect(await names({ system: SCT })).toEqual(['any', 'au', 'au-dated', 'both', 'expanded-us', 'int', 'over-au']);
      expect(await names({ system: SCT, edition: AU })).toEqual(['any', 'au', 'au-dated', 'both', 'over-au']);
      expect(await names({ system: SCT, edition: INT })).toEqual(['any', 'both', 'int']);
      expect(await names({ system: SCT, edition: US })).toEqual(['any', 'both', 'expanded-us']);
      expect(await names({ system: 'http://loinc.org' })).toEqual(['int']);
      // each is listed with SNOMED CT once, and its page says which versions it names
      expect((await store.list({ q: 'both' })).rows[0].systems).toEqual([SCT]);
      const id = (await store.byUrl(['http://example.org/vs/over-au'])).get('http://example.org/vs/over-au').vs_id;
      expect((await store.detail(id)).systems).toEqual([{ uri: SCT, direct: false, versions: [`${SCT}/${AU}`] }]);
      // the maps of a code system: how many from it, to it, and both, a column each
      const cell = pages.homePage([{ line_id: 3, uri: SCT, map_count: 30, maps_from: 16, maps_to: 22 }], { isManagerOf: () => false });
      expect(cell).toContain('<td data-sort="16"><a href="/mappings/maps?cs=3&amp;side=source" title="16 concept maps from this code system">16</a></td>' +
        '<td data-sort="22"><a href="/mappings/maps?cs=3&amp;side=target" title="22 concept maps to this code system">22</a></td>' +
        '<td data-sort="8"><a href="/mappings/maps?cs=3" title="8 concept maps both from and to this code system (in the other two counts as well): 30 in all">8</a></td>');
      expect(pages.homePage([{ line_id: 3, uri: SCT, map_count: 1, maps_from: 1, maps_to: 0 }], { isManagerOf: () => false }))
        .toContain('title="1 concept map from this code system">1</a></td><td data-sort="0"></td><td data-sort="0"></td>');
      // the links from an edition's code system say which edition
      const held = new Map([[SCT, [{ line_id: lines[INT], uri: SCT, edition: INT, title: 'International' }, { line_id: lines[AU], uri: SCT, edition: AU, title: 'Australian' }]]]);
      expect(pages.homePage([{ line_id: lines[AU], uri: SCT, edition: AU, title: 'Australian' }], { isManagerOf: () => false, valueSets: counts }))
        .toContain(`<a href="/mappings/vs?system=http%3A%2F%2Fsnomed.info%2Fsct&amp;edition=${AU}">5</a> <span class="mappings-hint" title="Value sets that depend on a version of this edition; ` +
          `the rest name SNOMED CT without a version, which is any edition">(<a href="/mappings/vs?system=http%3A%2F%2Fsnomed.info%2Fsct&amp;edition=${AU}&amp;named=1">3</a> by version)</span></td>`);
      expect(pages.homePage([{ line_id: 9, uri: SCT, edition: '31000003106' }], { isManagerOf: () => false, valueSets: new Map([[9, { total: 2, named: 0 }]]) })).toContain('>2</a> <span class="mappings-hint"');
      expect(pages.homePage([{ line_id: 9, uri: SCT, edition: '31000003106' }], { isManagerOf: () => false, valueSets: new Map([[9, { total: 2, named: 0 }]]) })).toContain('(none by version)');
      expect(pages.valueSetsPage(await store.list({ system: SCT, edition: AU, named: true }), { system: SCT, edition: AU, named: true, lines: held })).toContain('name a version of this edition');
      const listed = pages.valueSetsPage(await store.list({ system: SCT, edition: AU }), { system: SCT, edition: AU, lines: held });
      expect(listed).toContain(`depend on <a href="/mappings/cs/${lines[AU]}" title="http://snomed.info/sct">Australian</a>`);
      expect(listed).toContain(`<input type="hidden" name="edition" value="${AU}">`);
    } finally {
      await db.close();
    }
  });

  test('the closure of the imports stops at its limit, and says it is not all there', async () => {
    const { MappingsSqliteDatabase } = require('../../../tx/view/db-sqlite');
    const { migrate } = require('../../../tx/view/schema-sqlite');
    const { ValueSetStore } = require('../../../tx/view/vs-store');
    const { extractValueSet } = require('../../../tx/view/vs-content');
    const db = new MappingsSqliteDatabase(path.join(dir, 'chain', 'view.db'));
    await db.open();
    try {
      await migrate(db);
      // a chain of 30, each including the next: 435 rows
      const rows = Array.from({ length: 30 }, (x, i) => ({ ...extractValueSet(vs(`c${i}`, include({ valueSet: [`http://example.org/vs/c${i + 1}`] }))), key: 'k' }));
      const all = new ValueSetStore(db);
      await all.save(rows);
      expect(await all.buildClosure()).toEqual({ rows: 435, complete: true });
      expect(await new ValueSetStore(db, { maxClosure: 100 }).buildClosure()).toEqual({ rows: 101, complete: false });
      // and a value set names only so many code systems and value sets
      const wide = extractValueSet(vs('wide', include(...Array.from({ length: 3000 }, (x, i) => ({ system: `http://example.org/s${i}`, valueSet: [`http://example.org/vs/w${i}`] })))));
      expect([wide.systems.length, wide.imports.length]).toEqual([1000, 1000]);
    } finally {
      await db.close();
    }
  });

  test('a full text search whose words are too common to put in order takes the first matches; a page\'s query that takes too long is stopped', async () => {
    const { CodeSystemStore: Store } = require('../../../tx/view/cs-store');
    const { MappingsSqliteDatabase } = require('../../../tx/view/db-sqlite');
    const { migrate } = require('../../../tx/view/schema-sqlite');
    const file = path.join(dir, 'common', 'view.db');
    const db = new MappingsSqliteDatabase(file);
    await db.open();
    let pages;
    try {
      await migrate(db);
      // 'of' in 60,000 displays, 'résumé' in one of them, 'office' and 'offal' in one each
      await db.write(async (q) => {
        await q.run("INSERT INTO cs_line (line_id, uri, created) VALUES (1, 'http://example.org/common', '2027-01-01')");
        await q.insertMany('code', ['line_id', 'code', 'display'], Array.from({ length: 60000 }, (x, i) => [1, `c${i}`, i === 7 ? 'Résumé of things' : `Part ${i} of things`]));
        await q.insertMany('code', ['line_id', 'code', 'display'], [[1, 'x1', 'Office'], [1, 'x2', 'Offal']]);
      });
      await db.read(async (q) => {
        expect(await Store.rankOrder(q, 'code_text', 'of')).toBe('');
        expect(await Store.rankOrder(q, 'code_text', 'part of')).toBe('');
        // (the rarest word says how many there can be; case and accents as the index has them)
        expect(await Store.rankOrder(q, 'code_text', 'of RESUME')).toBe(' ORDER BY rank');
        expect(await Store.rankOrder(q, 'code_text', 'offi')).toBe(' ORDER BY rank');
        expect(await Store.rankOrder(q, 'code_text', 'nothing')).toBe(' ORDER BY rank');
        // (the last word may start a word: 'th' starts 'things')
        expect(await Store.rankOrder(q, 'code_text', 'of th')).toBe('');
      });
      // the pages' connections: a query may take only so long, and the next one is answered
      pages = new MappingsSqliteDatabase(file, { reader: true, queryTimeout: 50 });
      await pages.open();
      const slow = 'WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20000000) SELECT COUNT(*) AS c FROM n';
      // (more of them than there are connections: each one's place is taken at once)
      for (let i = 0; i < 5; i++) {
        await expect(pages.read(q => q.get(slow))).rejects.toMatchObject({ timeout: true });
      }
      expect((await pages.read(q => q.get('SELECT COUNT(*) AS c FROM code'))).c).toBe(60002);
    } finally {
      if (pages) {
        await pages.close();
      }
      await db.close();
    }
  });

  test('crawlers: a sitemap of the code systems, value sets and concept maps, and no searches or later pages of a list', async () => {
    const zlib = require('zlib');
    // (as get, with the headers a page sets, and the address a request came to)
    const fetch = (url, host = 'tx.example.org') => new Promise((resolve, reject) => {
      const headers = {};
      const res = { locals: {}, statusCode: 200, req: { url }, status(c) { this.statusCode = c; return this; }, type(t) { headers['content-type'] = t; return this; },
        send(body) { resolve({ status: this.statusCode, body, headers }); }, setHeader(k, v) { headers[k.toLowerCase()] = v; }, getHeader() {} };
      b.router.handle({ method: 'GET', url, headers: {}, protocol: 'https', get: () => host, query: Object.fromEntries(new URL(url, 'http://localhost').searchParams) },
        res, (e) => (e ? reject(e) : resolve({ status: 0, body: '' })));
    });
    const locs = (xml) => [...String(xml).matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]);
    const line = (await b.store.lines())[0];
    const sets = await b.valueSets.ids();
    const maps = await b.maps.maps();
    const expected = ['', '/vs', '/maps', ...(await b.store.lines()).map(l => `/cs/${l.line_id}`), ...sets.map(id => `/vs/${id}`), ...maps.map(m => `/maps/${m.map_id}`)]
      .map(p => `https://tx.example.org/tx/r5/browse${p}`);
    expect(sets.length).toBeGreaterThan(3);
    expect(maps.length).toBeGreaterThan(0);
    b.sitemapSize = 4;
    b.sitemap = null;
    try {
      const index = await fetch('/sitemap.xml');
      expect([index.status, index.headers['content-type'], index.headers['x-robots-tag']]).toEqual([200, 'application/xml', undefined]);
      const files = Math.ceil(expected.length / 4);
      expect(locs(index.body)).toEqual(Array.from({ length: files }, (_, i) => `https://tx.example.org/tx/r5/browse/sitemap-${i + 1}.xml.gz`));
      const all = [];
      for (let n = 1; n <= files; n++) {
        const part = await fetch(`/sitemap-${n}.xml.gz`);
        expect([part.status, part.headers['content-type']]).toEqual([200, 'application/gzip']);
        all.push(...locs(zlib.gunzipSync(part.body).toString('utf8')));
      }
      expect(all).toEqual(expected);
      expect((await fetch(`/sitemap-${files + 1}.xml.gz`)).status).toBe(404);
      expect((await fetch('/sitemap-0.xml.gz')).status).toBe(404);
      // the configured address, whatever the request says; else at most two addresses are kept
      b.baseUrl = 'https://tx.fhir.org/';
      expect(locs((await fetch('/sitemap.xml', 'evil.example')).body)[0]).toBe('https://tx.fhir.org/tx/r5/browse/sitemap-1.xml.gz');
      b.baseUrl = '';
      await fetch('/sitemap.xml', 'b.example');
      expect(locs((await fetch('/sitemap.xml', 'c.example&<')).body)[0]).toBe('https://c.example&amp;&lt;/tx/r5/browse/sitemap-1.xml.gz');
      expect(new Set([...b.sitemap.files.keys()].map(k => k.split(' ')[0])).size).toBe(2);
    } finally {
      b.sitemapSize = 50000;
      b.baseUrl = '';
      b.sitemap = null;
    }

    // a search and a later page say they aren't for crawlers; the pages of the sitemap don't
    const META = '<meta name="robots" content="noindex, nofollow"/>';
    for (const url of ['/vs?q=leaf', '/vs?offset=100', '/vs?system=http%3A%2F%2Fexample.org%2Fres&q=', `/maps/${maps[0].map_id}?offset=0`, `/cs/${line.line_id}?q=x`, '/search?q=x']) {
      const page = await fetch(url);
      expect([url, page.status, page.headers['x-robots-tag'], page.body.includes(META)]).toEqual([url, 200, 'noindex, nofollow', true]);
    }
    for (const url of ['/', '/vs', '/maps', `/vs/${sets[0]}`, `/maps/${maps[0].map_id}`, `/cs/${line.line_id}`, '/vs?system=http%3A%2F%2Fexample.org%2Fres']) {
      const page = await fetch(url);
      expect([url, page.status, page.headers['x-robots-tag'], page.body.includes(META)]).toEqual([url, 200, undefined, false]);
    }
    // (the parts of a page that are fetched on their own)
    expect((await fetch(`/cs/${line.line_id}/search`)).headers['x-robots-tag']).toBe('noindex, nofollow');
    const { DEFAULT_ROBOTS_TXT } = require('../../../library/server/robots');
    for (const rule of ['/*/browse*?q=', '/*/browse*&q=', '/*/browse*?offset=', '/*/browse*&offset=']) {
      expect(DEFAULT_ROBOTS_TXT).toContain(`Disallow: ${rule}\n`);
    }
  });

  test('more requests at once than the pages take are told to come back', async () => {
    const { MAX_IN_FLIGHT } = require('../../../tx/view/browser');
    const was = b.inFlight;
    b.inFlight = MAX_IN_FLIGHT;
    try {
      const busy = await get('/vs');
      expect(busy.status).toBe(503);
      expect(busy.body).toContain('The terminology browser is busy');
    } finally {
      b.inFlight = was;
    }
    expect((await get('/vs')).status).toBe(200);
    await new Promise(resolve => setImmediate(resolve));
    expect(b.inFlight).toBe(0);
  });

  test('when the thread that writes stops, an update fails rather than waits, and closing does not wait either', async () => {
    const view = new TxView({ file: path.join(dir, 'dead', 'view.db'), provider: () => provider, log, watchMs: 0 });
    await view.start();
    await view.update();
    expect(view.state.ready).toBe(true);
    await view.worker.terminate();
    await new Promise(resolve => setImmediate(resolve));
    await expect(view.ask({ op: 'inventory' })).rejects.toThrow('The thread that builds the view stopped');
    await expect(view.update()).rejects.toThrow('The thread that builds the view stopped');
    await view.tick();
    expect(view.state.failed).toContain('The thread that builds the view stopped');
    await view.close();
    // and a view closed while it is being built doesn't wait for the build
    const busy = new TxView({ file: path.join(dir, 'closing', 'view.db'), provider: () => provider, log, watchMs: 0 });
    await busy.start();
    const update = busy.update().catch(e => e);
    await busy.close();
    await update;
    expect(busy.worker).toBe(null);
  });

  test('when the value sets change and the code systems have not, only the value sets are gone through', async () => {
    const view = b.view;
    const store = b.valueSets;
    // leaf takes another code system, top goes, and a new one includes leaf
    sets = SETS().filter(v => !String(v.jsonObj.url).endsWith('/top'));
    sets[0] = vs('leaf', include({ system: 'http://example.org/new' }));
    sets.push(vs('fresh', include({ valueSet: ['http://example.org/vs/leaf'] })));
    await view.tick();
    expect(await store.count()).toBe(6); // (the providers say nothing has changed)
    signature = 'b';
    await view.tick();
    expect([view.state.built, view.state.dropped, view.state.problems, view.state.step]).toEqual([2, 1, [], 'Up to date']);
    expect(urls(await store.list({ system: 'http://example.org/new' })).sort()).toEqual(['fresh', 'leaf', 'middle']);
    expect(urls(await store.list({ system: 'http://example.org/res' }))).toEqual(['expanded']);
    // (the counts the code system list shows are worked out again)
    const resLine = (await b.store.lines()).find(l => l.uri === 'http://example.org/res').line_id;
    expect((await b.valueSetCounts()).get(resLine)).toEqual({ total: 1, named: 0 });
    // a provider that can't be read: it is said, and nothing is taken out
    provider.valueSetProviders[0].scanAllValueSets = async () => { throw new Error('database is closed'); };
    signature = 'c';
    await view.tick();
    expect(view.state.problems).toEqual(["Value sets: a provider's can't be read: database is closed"]);
    expect(await store.count()).toBe(6);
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
