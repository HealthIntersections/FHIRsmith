/**
 * One process serves several endpoints (/r4, /r5...), each with its own FHIR core package and so
 * its own http://hl7.org/fhir/ValueSet/ucum-common. The library's UCUM factory is shared by all of
 * them, so each endpoint must get its own copy to hold its common units: otherwise the endpoint
 * set up last decides the `canonical` filter (and the displays) for every endpoint (#516).
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Library } = require('../../tx/library');
const { UcumCodeSystemFactory } = require('../../tx/cs/cs-ucum');
const { UcumService } = require('../../tx/library/ucum-service');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');

const UCUM = 'http://unitsofmeasure.org';
const log = { info() {}, warn() {}, error() {}, debug() {} };

// what each endpoint's core package says the common units are
const PACKAGES = {
  'hl7.fhir.r4.core': { version: '4.0.1', units: ['g', 'kg', 'mg', 'ug', 'm'] },
  'hl7.fhir.r5.core': { version: '5.0.0', units: ['g', 'kg', 'm'] }
};
const ENDPOINTS = { '/r4': '4.0.1', '/r5': '5.0.0' };
// the units with canonical unit g that each endpoint must list, whatever else is set up
const GRAMS = { '/r4': ['g', 'kg', 'mg', 'ug'], '/r5': ['g', 'kg'] };

function writePackage(cacheFolder, name) {
  const { version, units } = PACKAGES[name];
  const pkg = path.join(cacheFolder, `${name}#${version}`, 'package');
  fs.mkdirSync(pkg, { recursive: true });
  fs.writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name, version, fhirVersions: [version] }));
  const vs = { resourceType: 'ValueSet', id: 'ucum-common', url: 'http://hl7.org/fhir/ValueSet/ucum-common', version,
    status: 'active', compose: { include: [{ system: UCUM, concept: units.map(code => ({ code, display: `${code} (${version})` })) }] } };
  fs.writeFileSync(path.join(pkg, 'ValueSet-ucum-common.json'), JSON.stringify(vs));
  fs.writeFileSync(path.join(pkg, '.index.json'), JSON.stringify({ 'index-version': 2, files: [
    { filename: 'ValueSet-ucum-common.json', resourceType: 'ValueSet', id: vs.id, url: vs.url, version: vs.version }
  ] }));
}

describe('UCUM common units are per endpoint', () => {
  let dir, i18n, ucumService, opContext;

  beforeAll(async () => {
    i18n = await TestUtilities.loadTranslations();
    opContext = new OperationContext('en', i18n);
    ucumService = new UcumService();
    await ucumService.init(fs.readFileSync(path.join(__dirname, '../../tx/data/ucum-essence.xml'), 'utf8'));
  });

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ucum-common-'));
    for (const name of Object.keys(PACKAGES)) {
      writePackage(dir, name);
    }
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  // a library with UCUM in it, and its endpoints set up in the order given
  async function setUp(paths) {
    const library = new Library(null, undefined, log, null);
    library.i18n = i18n;
    library.cacheFolder = dir;
    library.packageManager = { fetch: async (id) => `${id}#${PACKAGES[id].version}` };
    const shared = new UcumCodeSystemFactory(i18n, ucumService);
    library.registerProvider('test', shared);
    const providers = {};
    for (const p of paths) {
      providers[p] = await library.cloneWithFhirVersion(ENDPOINTS[p], null, p);
    }
    return { library, shared, providers };
  }

  async function close(providers) {
    for (const provider of Object.values(providers)) {
      for (const p of [...provider.valueSetProviders, ...provider.conceptMapProviders]) {
        await p.close?.();
      }
    }
  }

  // the codes a `canonical = g` filter expands to on this endpoint
  async function grams(provider) {
    const cs = provider.codeSystemFactories.get(UCUM).build(opContext, []);
    const ctxt = await cs.getPrepContext(true);
    await cs.filter(ctxt, true, 'canonical', '=', 'g');
    return ctxt.filters[0].codes.map(c => c.code);
  }

  test.each([[['/r4', '/r5']], [['/r5', '/r4']]])('each endpoint uses its own ucum-common, set up in the order %j', async (order) => {
    const { providers } = await setUp(order);
    try {
      for (const p of order) {
        expect(await grams(providers[p])).toEqual(GRAMS[p]);
        // the displays come from the endpoint's own list too
        const cs = providers[p].codeSystemFactories.get(UCUM).build(opContext, []);
        expect(await cs.display('kg')).toBe(`kg (${ENDPOINTS[p]})`);
      }
    } finally {
      await close(providers);
    }
  });

  test('each endpoint has its own factory, under every key; the library\'s is left alone', async () => {
    const { library, shared, providers } = await setUp(['/r4', '/r5']);
    try {
      const r4 = providers['/r4'].codeSystemFactories.get(UCUM);
      const r5 = providers['/r5'].codeSystemFactories.get(UCUM);
      expect(r4).not.toBe(r5);
      expect(r4).not.toBe(shared);
      expect(r5).not.toBe(shared);
      expect(r4.ucumService).toBe(ucumService);
      expect(r5.ucumService).toBe(ucumService);
      // the library still has the one it loaded, with no endpoint's common units in it
      expect(library.codeSystemFactories.get(UCUM)).toBe(shared);
      expect(shared.commonUnits).toBeUndefined();
      // the versioned keys give the endpoint's copy, not the shared factory
      for (const provider of Object.values(providers)) {
        const own = provider.codeSystemFactories.get(UCUM);
        expect(provider.codeSystemFactories.size).toBe(library.codeSystemFactories.size);
        for (const [key, factory] of provider.codeSystemFactories) {
          expect(key.startsWith(UCUM)).toBe(true);
          expect(factory).toBe(own);
        }
      }
    } finally {
      await close(providers);
    }
  });
});
