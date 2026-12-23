/**
 * The server's own resources checked for modifier extensions in the background at startup
 * (tx/library/modifier-scan.js), so that the first request to use a big one doesn't walk it:
 * ICD-10-CM's 98,000 concepts held tx.fhir.org's event loop for 1.7 s. A package whose files
 * haven't changed since the last scan isn't walked again.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { Library } = require('../../tx/library');
const { Provider, CodeSystemMap } = require('../../tx/provider');
const { Extensions } = require('../../tx/library/extensions');
const { ModifierScan, SCAN_FILE } = require('../../tx/library/modifier-scan');
const { CONCEPTMAP_KNOWN_MODIFIERS, EXT_OLD_CONCEPTMAP_EQUIVALENCE } = require('../../tx/library/conceptmap');
const Logger = require('../../library/server/logger');

const UNKNOWN = 'http://example.org/fhir/StructureDefinition/not-understood';

const RESOURCES = {
  'CodeSystem-big.json': { resourceType: 'CodeSystem', id: 'big', url: 'http://example.org/cs/big', version: '1', status: 'active', content: 'complete',
    concept: Array.from({ length: 12000 }, (_, i) => ({ code: 'c' + i, display: 'Concept ' + i, property: [{ code: 'inactive', valueBoolean: false }] })) },
  'CodeSystem-small.json': { resourceType: 'CodeSystem', id: 'small', url: 'http://example.org/cs/small', version: '1', status: 'active', content: 'complete', concept: [{ code: 'a' }] },
  'CodeSystem-modified.json': { resourceType: 'CodeSystem', id: 'modified', url: 'http://example.org/cs/modified', version: '1', status: 'active', content: 'complete',
    concept: [{ code: 'a' }, { code: 'b', modifierExtension: [{ url: UNKNOWN, valueBoolean: true }] }] },
  'ValueSet-good.json': { resourceType: 'ValueSet', id: 'good', url: 'http://example.org/vs/good', version: '1', status: 'active', compose: { include: [{ system: 'http://example.org/cs/big' }] } },
  'ConceptMap-known.json': { resourceType: 'ConceptMap', id: 'known', url: 'http://example.org/cm/known', version: '1', status: 'active',
    group: [{ source: 'http://example.org/cs/small', target: 'http://example.org/cs/big', element: [{ code: 'a', target: [{ code: 'c1',
      modifierExtension: [{ url: EXT_OLD_CONCEPTMAP_EQUIVALENCE, valueCode: 'equivalent' }] }] }] }] },
  'ConceptMap-unknown.json': { resourceType: 'ConceptMap', id: 'unknown', url: 'http://example.org/cm/unknown', version: '1', status: 'active',
    group: [{ source: 'http://example.org/cs/small', target: 'http://example.org/cs/big', modifierExtension: [{ url: UNKNOWN, valueBoolean: true }], element: [{ code: 'a' }] }] }
};

const quiet = { info() {}, debug() {}, error() {}, warn() {} };

describe('the modifier extension scan', () => {
  let tmp, content, cache;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modifier-scan-'));
    content = path.join(tmp, 'content');
    cache = path.join(tmp, '.cache');
    fs.mkdirSync(content);
    for (const [name, json] of Object.entries(RESOURCES)) {
      fs.writeFileSync(path.join(content, name), JSON.stringify(json));
    }
    jest.spyOn(Logger.getInstance(), '_log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  /** a process starting: a library, loading the folder (its own objects) */
  async function load() {
    const library = new Library(null, null, quiet, null);
    library.cacheFolder = cache;
    await library.loadFolder(content, false, 'npm');
    return library;
  }

  const resources = (library) => ({
    cs: Object.fromEntries(library.codeSystemProviders.flatMap(p => p.codeSystems).map(cs => [cs.id || cs.jsonObj.id, cs])),
    vs: [...new Set(library.valueSetProviders.flatMap(p => [...p.valueSetMap.values()]))],
    cm: Object.fromEntries([...new Set(library.conceptMapProviders.flatMap(p => [...p.conceptMapMap.values()]))].map(cm => [(cm.jsonObj || cm).id, cm]))
  });
  const checked = (r) => Extensions.knownNoModifiersAnywhere(r);

  test('every resource is walked: what passes is remembered, what has one that isn\'t understood is not', async () => {
    const library = await load();
    const stats = await library.modifierScan.start({ folder: cache, write: true });
    expect(stats).toMatchObject({ packages: 1, unchanged: 0, marked: 0, walked: 6, failed: 2 });
    const { cs, vs, cm } = resources(library);
    expect(checked(cs.big)).toBe(true);
    expect(checked(cs.small)).toBe(true);
    expect(vs.every(checked)).toBe(true);
    expect(checked(cm.known)).toBe(true); // a modifier extension $translate understands
    expect(checked(cs.modified)).toBe(false);
    expect(checked(cm.unknown)).toBe(false);
    // so a request that uses one of those is refused, as before
    expect(() => Extensions.checkNoModifiersAnywhere(cs.modified, 'CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN', 'code system', 'x'))
      .toThrow(/CodeSystem\.concept\[1\] has a modifier extension that isn't understood/);
    // and the record says so
    const record = JSON.parse(fs.readFileSync(path.join(cache, SCAN_FILE), 'utf8'));
    const [entry] = Object.values(record.packages);
    expect(entry.failed.sort()).toEqual(['CodeSystem|http://example.org/cs/modified|1', 'ConceptMap|http://example.org/cm/unknown|1']);
  });

  test('the next start: an unchanged package is not walked again', async () => {
    await (await load()).modifierScan.start({ folder: cache, write: true });
    const library = await load(); // a new process: new objects
    const walks = jest.spyOn(Extensions, 'checkNoModifiersAnywhereAsync');
    const stats = await library.modifierScan.start({ folder: cache, write: true });
    expect(walks).not.toHaveBeenCalled();
    expect(stats).toMatchObject({ packages: 1, unchanged: 1, marked: 4, walked: 0 });
    const { cs, cm } = resources(library);
    expect(checked(cs.big)).toBe(true);
    expect(checked(cm.known)).toBe(true);
    // what failed is still looked at when it's used
    expect(checked(cs.modified)).toBe(false);
    expect(checked(cm.unknown)).toBe(false);
  });

  test('a package whose files have changed is walked again', async () => {
    await (await load()).modifierScan.start({ folder: cache, write: true });
    const fixed = { ...RESOURCES['CodeSystem-modified.json'], concept: [{ code: 'a' }, { code: 'b' }] };
    fs.writeFileSync(path.join(content, 'CodeSystem-modified.json'), JSON.stringify(fixed));
    const library = await load();
    const stats = await library.modifierScan.start({ folder: cache, write: true });
    expect(stats).toMatchObject({ unchanged: 0, walked: 6, failed: 1 });
    expect(checked(resources(library).cs.modified)).toBe(true);
  });

  test('a worker reads the record, but doesn\'t write it', async () => {
    let library = await load();
    let stats = await library.modifierScan.start({ folder: cache, write: false });
    expect(stats.walked).toBe(6);
    expect(fs.existsSync(path.join(cache, SCAN_FILE))).toBe(false);
    // the master's record is what a worker goes by
    await (await load()).modifierScan.start({ folder: cache, write: true });
    library = await load();
    stats = await library.modifierScan.start({ folder: cache, write: false });
    expect(stats).toMatchObject({ unchanged: 1, walked: 0 });
  });

  test('a record made by other rules (other known modifier extensions) is not used', async () => {
    await (await load()).modifierScan.start({ folder: cache, write: true });
    const file = path.join(cache, SCAN_FILE);
    const record = JSON.parse(fs.readFileSync(file, 'utf8'));
    fs.writeFileSync(file, JSON.stringify({ ...record, rules: '0|[]' }));
    const stats = await (await load()).modifierScan.start({ folder: cache, write: true });
    expect(stats).toMatchObject({ unchanged: 0, walked: 6 });
    // (and a record that can't be read is the same as none)
    fs.writeFileSync(file, 'not json');
    expect((await (await load()).modifierScan.start({ folder: cache, write: true })).walked).toBe(6);
  });

  test('the biggest are walked first, a piece at a time', async () => {
    const library = await load();
    const order = [];
    const real = Extensions.checkNoModifiersAnywhereAsync.bind(Extensions);
    jest.spyOn(Extensions, 'checkNoModifiersAnywhereAsync').mockImplementation((r, ...rest) => {
      order.push((r.jsonObj || r).id);
      return real(r, ...rest);
    });
    const immediates = jest.spyOn(global, 'setImmediate');
    await library.modifierScan.start({ folder: cache, write: true });
    expect(order[0]).toBe('big');
    // the big code system alone is 36,000 objects: several pauses in its walk
    expect(immediates.mock.calls.length).toBeGreaterThanOrEqual(5);
  });

  test('stopped (the module shutting down), it does no more', async () => {
    const library = await load();
    library.modifierScan.stop();
    const stats = await library.modifierScan.start({ folder: cache, write: true });
    expect(stats.walked).toBe(0);
    expect(fs.existsSync(path.join(cache, SCAN_FILE))).toBe(false);
  });

  test('an endpoint\'s core packages are scanned too (Provider.loadNpm onLoaded)', async () => {
    // a package, as the package manager leaves it in the cache
    const pkg = path.join(cache, 'example.core#1.0.0');
    fs.mkdirSync(path.join(pkg, 'package'), { recursive: true });
    fs.writeFileSync(path.join(pkg, 'package', 'package.json'), JSON.stringify({ name: 'example.core', version: '1.0.0', fhirVersions: ['5.0.0'] }));
    const files = [];
    for (const [name, json] of Object.entries(RESOURCES)) {
      fs.writeFileSync(path.join(pkg, 'package', name), JSON.stringify(json));
      files.push({ filename: name, resourceType: json.resourceType, id: json.id, url: json.url, version: json.version });
    }
    fs.writeFileSync(path.join(pkg, 'package', '.index.json'), JSON.stringify({ 'index-version': 2, files }));
    const scan = new ModifierScan({ log: quiet });
    // (as cloneWithFhirVersion makes it)
    const provider = new Provider();
    provider.codeSystems = new CodeSystemMap();
    provider.valueSetProviders = [];
    provider.conceptMapProviders = [];
    await provider.loadNpm({ fetch: async () => 'example.core#1.0.0' }, cache, 'example.core#1.0.0', false, 'npm',
      { onLoaded: (loader, parts) => scan.addPackage(loader, parts) });
    const stats = await scan.start({ folder: cache, write: true });
    expect(stats).toMatchObject({ packages: 1, walked: 6, failed: 2 });
  });
});

describe('checkNoModifiersAnywhereAsync', () => {
  const big = (extra = {}) => ({ resourceType: 'CodeSystem', url: 'http://x', concept: Array.from({ length: 20000 }, (_, i) => ({ code: 'c' + i, ...(i === 19999 ? extra : {}) })) });

  test('walks a piece at a time, and remembers what passed', async () => {
    const r = big();
    let pauses = 0;
    await Extensions.checkNoModifiersAnywhereAsync(r, 'CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN', 'code system', 'x', [], async () => { pauses++; });
    expect(pauses).toBeGreaterThanOrEqual(3);
    expect(Extensions.knownNoModifiersAnywhere(r)).toBe(true);
  });

  test('refuses what the walk straight through refuses, with the same issue', async () => {
    const sync = (() => { try { Extensions.checkNoModifiersAnywhere(big({ modifierExtension: [{ url: UNKNOWN }] }), 'CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN', 'code system', 'x'); } catch (e) { return e; } })();
    const r = big({ modifierExtension: [{ url: UNKNOWN }] });
    const async = await Extensions.checkNoModifiersAnywhereAsync(r, 'CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN', 'code system', 'x', [], async () => {}).catch(e => e);
    expect(async.message).toBe(sync.message);
    expect(async.msgId).toBe('CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN');
    expect(async.message).toMatch(/CodeSystem\.concept\[19999\]/);
    expect(Extensions.knownNoModifiersAnywhere(r)).toBe(false);
  });

  test('nor does it read the concepts of an include held in a database', async () => {
    const { STORED_CONCEPTS } = require('../../tx/library/stored-concepts');
    const include = { system: 'http://example.org/cs' };
    include[STORED_CONCEPTS] = { count: 1, lookup: () => null };
    Object.defineProperty(include, 'concept', { enumerable: true, get() { throw new Error('read the stored concepts'); } });
    const vs = { resourceType: 'ValueSet', compose: { include: [include] } };
    await expect(Extensions.checkNoModifiersAnywhereAsync(vs, 'X', 'value set', 'u')).resolves.toBeUndefined();
  });

  test('a modifier extension it is told is understood, where it is understood, passes', async () => {
    const cm = { resourceType: 'ConceptMap', group: [{ element: [{ code: 'a', target: [{ code: 'b', modifierExtension: [{ url: EXT_OLD_CONCEPTMAP_EQUIVALENCE }] }] }] }] };
    await Extensions.checkNoModifiersAnywhereAsync(cm, 'CONCEPTMAP_MODIFIER_EXTENSION_UNKNOWN', 'concept map', 'x', CONCEPTMAP_KNOWN_MODIFIERS);
    expect(Extensions.knownNoModifiersAnywhere(cm)).toBe(true);
  });
});
