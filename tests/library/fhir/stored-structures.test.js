//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Stored StructureDefinition models (library/fhir/stored-structures.js): storing a context and
 * loading it again, what is left out, files that aren't models, and that the models in the
 * repository are what the packages, the convertor and the package hacks give now.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const folders = require('../../../library/server/folder-setup');
const { PackageManager } = require('../../../library/fhir/package-manager');
const { loadStructures } = require('../../../library/fhir/fhir-model');
const { StructureDefinitionContext } = require('../../../library/fhir/structure-definition-context');
const { FHIRPathEngine } = require('../../../library/fhir/fhirpath/fhirpath-engine');
const {
  STORED_FORMAT, STORED_PACKAGES, slim, storeStructures, saveStructures, readStored, loadStoredStructures, storedStructuresFile,
  deriveStoredStructures
} = require('../../../library/fhir/stored-structures');

const PACKAGE_SERVERS = ['https://packages2.fhir.org/packages', 'https://packages.fhir.org'];
const PKG = { id: 'example.pkg', version: '1.0.0' };

function sd(name, extra = {}) {
  return {
    resourceType: 'StructureDefinition',
    id: name,
    text: { status: 'generated', div: '<div xmlns="http://www.w3.org/1999/xhtml">x</div>' },
    url: `http://example.org/StructureDefinition/${name}`,
    version: '1.0.0',
    name,
    status: 'active',
    description: 'About ' + name,
    fhirVersion: '5.0.0',
    mapping: [{ identity: 'rim', uri: 'http://hl7.org/v3' }],
    kind: 'logical',
    abstract: false,
    type: `http://example.org/StructureDefinition/${name}`,
    baseDefinition: 'http://hl7.org/fhir/StructureDefinition/Base',
    derivation: 'specialization',
    snapshot: {
      element: [
        { id: name, path: name, short: 'short', definition: 'definition', min: 0, max: '*' },
        {
          id: `${name}.code`, path: `${name}.code`, short: 'short', definition: 'definition', _definition: { id: 'd1' }, comment: 'comment',
          requirements: 'why', alias: ['other'], min: 1, max: '1', type: [{ code: 'code' }],
          example: [{ label: 'x', valueCode: 'a' }], fixedCode: 'a',
          constraint: [{ key: 'x-1', severity: 'error', human: 'Must be a', expression: "$this = 'a'", requirements: 'why' }],
          binding: { strength: 'required', description: 'codes', valueSet: 'http://example.org/ValueSet/x' },
          mapping: [{ identity: 'rim', map: 'CD' }]
        }
      ]
    },
    differential: { element: [{ id: name, path: name }] },
    ...extra
  };
}

describe('stored structures', () => {
  test('a StructureDefinition is stored without its documentation, and is not changed', () => {
    const original = sd('Thing');
    const before = JSON.stringify(original);
    const s = slim(original);
    expect(JSON.stringify(original)).toBe(before);
    for (const k of ['text', 'description', 'mapping', 'differential']) {
      expect(s[k]).toBeUndefined();
    }
    const code = s.snapshot.element[1];
    expect(code).toEqual({
      id: 'Thing.code', path: 'Thing.code', min: 1, max: '1', type: [{ code: 'code' }], fixedCode: 'a',
      constraint: [{ key: 'x-1', severity: 'error', human: 'Must be a', expression: "$this = 'a'" }],
      binding: { strength: 'required', valueSet: 'http://example.org/ValueSet/x' }
    });
  });

  test('a StructureDefinition with no snapshot keeps its differential', () => {
    const original = sd('Thing');
    delete original.snapshot;
    expect(slim(original).differential).toEqual(original.differential);
  });

  test('a context is stored and loaded again', () => {
    const ctx = new StructureDefinitionContext();
    ctx.seeAll([sd('Thing'), sd('Other')], PKG);
    ctx.see(sd('Third'), { id: 'another.pkg', version: '2.0.0' });
    const loaded = loadStoredStructures(storeStructures(ctx, PKG));
    expect(loaded.size()).toBe(2);
    expect(loaded.stored).toEqual([PKG]);
    expect(ctx.stored).toEqual([]);
    const thing = loaded.fetchStructureDefinition('http://example.org/StructureDefinition/Thing');
    expect(thing).toEqual(slim(sd('Thing')));
    expect(loaded.fetchTypeDefinition('Other').name).toBe('Other');
    expect(loaded.hasStructureDefinition('http://example.org/StructureDefinition/Third')).toBe(false);
    expect(loaded.entries.map(e => e.packageInfo)).toEqual([PKG, PKG]);
  });

  test('storing the same definitions gives the same bytes', () => {
    const make = () => {
      const ctx = new StructureDefinitionContext();
      ctx.seeAll([sd('Thing'), sd('Other')], PKG);
      return storeStructures(ctx, PKG);
    };
    expect(make().equals(make())).toBe(true);
  });

  test('a model is loaded into a context that has other definitions, and to and from a file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stored-structures-'));
    try {
      const ctx = new StructureDefinitionContext();
      ctx.see(sd('Thing'), PKG);
      const file = path.join(dir, 'sub', 'model.json.gz');
      saveStructures(ctx, PKG, file);
      const target = new StructureDefinitionContext();
      target.see(sd('Mine'));
      expect(loadStoredStructures(file, { structures: target })).toBe(target);
      expect(target.size()).toBe(2);
      expect(target.fetchTypeDefinition('Thing').name).toBe('Thing');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  test('nothing from the package: nothing to store', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(sd('Thing'));
    expect(() => storeStructures(ctx, PKG)).toThrow(/no StructureDefinitions from example.pkg#1.0.0/);
  });

  test('what is not a complete model of this format is refused', () => {
    const zip = (o) => zlib.gzipSync(typeof o === 'string' ? o : JSON.stringify(o));
    const good = { format: STORED_FORMAT, package: PKG, structures: [], complete: true };
    expect(readStored(zip(good)).structures).toEqual([]);
    expect(() => readStored(Buffer.from('not gzip'))).toThrow(/Unable to read/);
    expect(() => readStored(zip('{"format":'))).toThrow(/Unable to read/);
    expect(() => readStored(zip({ ...good, format: STORED_FORMAT + 1 }))).toThrow(/not stored structures in format/);
    expect(() => readStored(zip({ ...good, complete: undefined }))).toThrow(/not complete/);
    expect(() => readStored(zip({ ...good, structures: null }))).toThrow(/not complete/);
    expect(() => readStored(zip({ ...good, package: null }))).toThrow(/not complete/);
    const whole = zip(good);
    expect(() => readStored(whole.subarray(0, whole.length - 10))).toThrow(/Unable to read/);
    expect(() => readStored(path.join(os.tmpdir(), 'no-such-stored-structures.json.gz'))).toThrow(/Unable to read/);
  });

  test('only the packages with models in the repository have one', () => {
    expect(storedStructuresFile('hl7.fhir.r4.core', '4.0.1')).toMatch(/hl7\.fhir\.r4\.core-4\.0\.1\.structures\.json\.gz$/);
    expect(storedStructuresFile('hl7.fhir.r5.core', '5.0.0')).not.toBeNull();
    expect(storedStructuresFile('hl7.fhir.r4.core', '4.0.0')).toBeNull();
    expect(storedStructuresFile('../../../etc/passwd', '1')).toBeNull();
  });
});

describe('the stored models in the repository', () => {
  const cache = folders.subDir('terminology-cache');
  const packageManager = new PackageManager(PACKAGE_SERVERS, cache);
  // a package manager that can't fetch: the stored models need no package
  const noPackages = { cacheFolder: cache, fetch: async (id, version) => { throw new Error(`${id}#${version} was fetched`); } };

  test.each(STORED_PACKAGES)('%s is what the package gives now (else: node tools/fhir-structures/build.js)', async (pkg) => {
    const [id, version] = pkg.split('#');
    const derived = await deriveStoredStructures({ package: pkg, packageManager, cacheFolder: path.join(cache, 'models') });
    const stored = fs.readFileSync(storedStructuresFile(id, version));
    // compared as what they hold (zlib versions may compress differently)
    expect(zlib.gunzipSync(stored).equals(zlib.gunzipSync(derived))).toBe(true);
  }, 120000);

  test('R4 is loaded from the stored model, as R6, without the package', async () => {
    const structures = await loadStructures({ packages: ['hl7.fhir.r4.core#4.0.1'], packageManager: noPackages });
    expect(structures.stored).toEqual([{ id: 'hl7.fhir.r4.core', version: '4.0.1' }]);
    const patient = structures.fetchTypeDefinition('Patient');
    expect(patient.fhirVersion).toBe('4.0.1');
    expect(patient.text).toBeUndefined();
    expect(patient.snapshot.element.length).toBeGreaterThan(40);
    // converted: R4's xpath is an extension in R6
    const dom2 = patient.snapshot.element[0].constraint.find(c => c.key === 'dom-2');
    expect(dom2.xpath).toBeUndefined();
    expect(dom2.expression).toBe('contained.contained.empty()');
    // fixed: the package hacks type Resource.id as id
    const id = structures.fetchTypeDefinition('Resource').snapshot.element.find(e => e.path === 'Resource.id');
    expect(id.type[0].extension).toEqual([{ url: 'http://hl7.org/fhir/StructureDefinition/structuredefinition-fhir-type', valueUrl: 'id' }]);
    expect(structures.getResourceNames()).toContain('Observation');
  });

  test('the FHIRPath engine checks types against the stored R4 and R5 models', async () => {
    for (const [pkg, version] of [['hl7.fhir.r4.core#4.0.1', '4.0.1'], ['hl7.fhir.r5.core#5.0.0', '5.0.0']]) {
      const structures = await loadStructures({ packages: [pkg], packageManager: noPackages });
      const engine = new FHIRPathEngine(structures, { version });
      const frame = engine.newFrame();
      const td = engine.check(null, frame, 'Patient', 'Patient', 'Patient', engine.parse(frame, 'name.given.first()'));
      expect(td.describe()).toContain('string');
      expect(() => engine.check(null, frame, 'Patient', 'Patient', 'Patient', engine.parse(frame, 'name.givn'))).toThrow();
    }
  });

  test('complete: true reads the package instead', async () => {
    const structures = await loadStructures({ packages: ['hl7.fhir.r5.core#5.0.0'], packageManager, complete: true });
    expect(structures.stored).toEqual([]);
    const patient = structures.fetchTypeDefinition('Patient');
    expect(patient.differential).toBeDefined();
    expect(typeof patient.snapshot.element[0].definition).toBe('string');
  }, 120000);
});
