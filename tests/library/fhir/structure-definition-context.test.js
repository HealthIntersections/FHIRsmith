//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// library/fhir/structure-definition-context.js: the StructureDefinition part of Java's IWorkerContext.

const path = require('path');
const folders = require('../../../library/server/folder-setup');
const { PackageManager } = require('../../../library/fhir/package-manager');
const { readStructureDefinitions } = require('../../../library/fhir/fhir-model');
const { StructureDefinitionContext, compareByResourceVersion } = require('../../../library/fhir/structure-definition-context');

const SD = 'http://hl7.org/fhir/StructureDefinition/';

function sd(props) {
  return { resourceType: 'StructureDefinition', status: 'active', snapshot: { element: [] }, ...props };
}
const type = (name, props = {}) => sd({ url: SD + name, name, type: name, kind: 'complex-type', derivation: 'specialization', abstract: false, ...props });
const profile = (url, version, props = {}) => sd({ url, version, name: 'P', type: 'Patient', kind: 'resource', derivation: 'constraint', abstract: false, ...props });

describe('versions', () => {
  test('the order: no version first, then semver, integers, natural order', () => {
    expect(compareByResourceVersion(null, '1.0.0')).toBe(-1);
    expect(compareByResourceVersion('1.10.0', '1.9.0')).toBe(1);
    expect(compareByResourceVersion('1.0.0-ballot', '1.0.0')).toBe(-1);
    expect(compareByResourceVersion('10', '9')).toBe(1);
    expect(compareByResourceVersion('2020-10', '2020-9')).toBe(1);
  });

  test('a url gets the latest version; url|version gets that one, or its major.minor', () => {
    const ctx = new StructureDefinitionContext();
    const p = 'http://example.org/StructureDefinition/p';
    ctx.see(profile(p, '1.2.0'));
    ctx.see(profile(p, '1.10.0'));
    ctx.see(profile(p, '1.2.5'));
    ctx.see(profile(p, '2.0.0-ballot'));
    expect(ctx.fetchStructureDefinition(p).version).toBe('2.0.0-ballot');
    expect(ctx.fetchStructureDefinition(p, '1.2.0').version).toBe('1.2.0');
    expect(ctx.fetchStructureDefinition(`${p}|1.10.0`).version).toBe('1.10.0');
    // major.minor: the latest with it
    expect(ctx.fetchStructureDefinition(`${p}|1.2`).version).toBe('1.2.5');
    // an unknown patch: the latest with its major.minor
    expect(ctx.fetchStructureDefinition(`${p}|1.2.9`).version).toBe('1.2.5');
    // a major.minor.patch with a label
    expect(ctx.fetchStructureDefinition(`${p}|2.0.0`).version).toBe('2.0.0-ballot');
    // wildcards
    expect(ctx.fetchStructureDefinition(`${p}|1.x.x`).version).toBe('1.10.0');
    expect(ctx.fetchStructureDefinition(`${p}|1.x`)).toBeNull(); // as Java: a wildcard for each part
    expect(ctx.fetchStructureDefinition(`${p}|3.0.0`)).toBeNull();
    expect(ctx.fetchStructureDefinition('http://example.org/other')).toBeNull();
    expect(ctx.hasStructureDefinition(`${p}|1.2`)).toBe(true);
    expect(ctx.hasStructureDefinition(`${p}|4.0`)).toBe(false);
    expect(ctx.getVersionList(p).map(s => s.version)).toEqual(['1.2.0', '1.2.5', '1.10.0', '2.0.0-ballot']);
  });

  test('the same version: the later package version, then the later one seen', () => {
    const ctx = new StructureDefinitionContext();
    const p = 'http://example.org/StructureDefinition/p';
    ctx.see(profile(p, '1.0.0', { title: 'from 2.0' }), { id: 'ex.pkg', version: '2.0.0' });
    ctx.see(profile(p, '1.0.0', { title: 'from 1.0' }), { id: 'ex.pkg', version: '1.0.0' });
    expect(ctx.fetchStructureDefinition(p).title).toBe('from 2.0');
    ctx.see(profile(p, '1.0.0', { title: 'no package' }));
    // one from a package comes before one from none
    expect(ctx.fetchStructureDefinition(p).title).toBe('no package');
    const ctx2 = new StructureDefinitionContext();
    ctx2.see(profile(p, '1.0.0', { title: 'first' }));
    ctx2.see(profile(p, '1.0.0', { title: 'second' }), { id: 'a', version: '1.0.0' });
    ctx2.see(profile(p, '1.0.0', { title: 'third' }), { id: 'b', version: '1.0.0' });
    expect(ctx2.fetchStructureDefinition(p).title).toBe('first');
  });

  test('seen again from the same package: replaced', () => {
    const ctx = new StructureDefinitionContext();
    const p = 'http://example.org/StructureDefinition/p';
    ctx.see(profile(p, '1.0.0', { title: 'old' }), { id: 'ex.pkg', version: '1.0.0' });
    ctx.see(profile(p, '1.0.0', { title: 'new' }), { id: 'ex.pkg', version: '1.0.0' });
    expect(ctx.size()).toBe(1);
    expect(ctx.fetchStructureDefinition(p).title).toBe('new');
  });

  test('a profile reference: the fragment is dropped', () => {
    const ctx = new StructureDefinitionContext();
    const p = 'http://example.org/StructureDefinition/p';
    ctx.see(profile(p, '1.0.0'));
    expect(ctx.findProfile(`${p}#Patient.name`).url).toBe(p);
    expect(ctx.findProfile(`${p}|1.0.0#x`).version).toBe('1.0.0');
    expect(ctx.findProfileStr(p).url).toBe(p);
    expect(ctx.findProfile(null)).toBeNull();
  });

  test('not a StructureDefinition: refused', () => {
    const ctx = new StructureDefinitionContext();
    expect(() => ctx.see({ resourceType: 'ValueSet', url: 'x' })).toThrow(/Not a StructureDefinition/);
    expect(() => ctx.see({ resourceType: 'StructureDefinition' })).toThrow(/with a url/);
  });
});

describe('types', () => {
  test('by name: specialisations only, not profiles', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(type('HumanName'));
    ctx.see(profile('http://example.org/StructureDefinition/p', '1.0.0'));
    ctx.see(type('Patient', { kind: 'resource' }));
    expect(ctx.fetchTypeDefinition('HumanName').url).toBe(SD + 'HumanName');
    expect(ctx.fetchTypeDefinition('Patient').derivation).toBe('specialization');
    expect(ctx.fetchTypeDefinitions('Patient')).toHaveLength(1);
    expect(ctx.fetchTypeDefinition('Nothing')).toBeNull();
    // an absolute url is a url
    expect(ctx.fetchTypeDefinition('http://example.org/StructureDefinition/p').derivation).toBe('constraint');
  });

  test('a logical model: by its type url, and by its tail', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(sd({ url: 'http://example.org/StructureDefinition/Thing', name: 'Thing', type: 'http://example.org/StructureDefinition/Thing', kind: 'logical', derivation: 'specialization' }));
    expect(ctx.fetchTypeDefinition('Thing').url).toBe('http://example.org/StructureDefinition/Thing');
    expect(ctx.fetchTypeDefinition('http://example.org/StructureDefinition/Thing').name).toBe('Thing');
  });

  test('more than one: the one in the FHIR namespace, else ambiguous', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(type('Thing'));
    ctx.see(sd({ url: 'http://example.org/StructureDefinition/Thing', name: 'Thing', type: 'Thing', kind: 'complex-type', derivation: 'specialization' }));
    expect(ctx.fetchTypeDefinition('Thing').url).toBe(SD + 'Thing');
    const ctx2 = new StructureDefinitionContext();
    ctx2.see(sd({ url: 'http://a.org/Thing', name: 'Thing', type: 'Thing', kind: 'complex-type', derivation: 'specialization' }));
    ctx2.see(sd({ url: 'http://b.org/Thing', name: 'Thing', type: 'Thing', kind: 'complex-type', derivation: 'specialization' }));
    expect(ctx2.fetchTypeDefinition('Thing')).toBeNull();
  });

  test('two in the FHIR namespace: a master package overriding the base, else ambiguous', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(type('Patient', { version: '5.0.0', kind: 'resource', title: 'core' }), { id: 'hl7.fhir.r5.core', version: '5.0.0' });
    ctx.see(type('Patient', { version: '6.0.0-cibuild', kind: 'resource', title: 'incubator' }), { id: 'hl7.fhir.uv.incubator', version: '0.1.0', master: true });
    expect(ctx.fetchTypeDefinition('Patient').title).toBe('incubator');
    expect(ctx.fetchStructureDefinition(SD + 'Patient').title).toBe('incubator');
    expect(ctx.fetchStructureDefinition(SD + 'Patient', '5.0.0').title).toBe('core');
    const ctx2 = new StructureDefinitionContext();
    ctx2.see(type('Patient', { version: '5.0.0', kind: 'resource' }), { id: 'a', version: '1.0.0' });
    ctx2.see(sd({ url: SD + 'Patient2', name: 'Patient', type: 'Patient', kind: 'resource', derivation: 'specialization' }), { id: 'b', version: '1.0.0' });
    expect(() => ctx2.fetchTypeDefinition('Patient')).toThrow(/Ambiguous type Patient/);
  });

  test('an examples package: no types, and doesn\'t replace a url already seen', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(type('Thing', { title: 'real' }));
    expect(ctx.see(type('Thing', { title: 'example' }), { id: 'ex.examples', version: '1.0.0', examples: true })).toBe(false);
    expect(ctx.see(type('Other', { title: 'example' }), { id: 'ex.examples', version: '1.0.0', examples: true })).toBe(true);
    expect(ctx.fetchTypeDefinition('Thing').title).toBe('real');
    expect(ctx.fetchTypeDefinition('Other')).toBeNull();
    expect(ctx.fetchStructureDefinition(SD + 'Other').title).toBe('example');
  });

  test('primitive, data type, abstract, resource names', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(type('fancyString', { kind: 'primitive-type' }));
    ctx.see(type('Gadget'));
    ctx.see(type('Resource', { kind: 'resource', abstract: true }));
    ctx.see(type('Patient', { kind: 'resource' }));
    ctx.see(type('Account', { kind: 'resource' }));
    ctx.see(profile('http://example.org/StructureDefinition/p', '1.0.0', { name: 'NotAResourceName' }));
    expect(ctx.isPrimitiveType('fancyString')).toBe(true);
    expect(ctx.isPrimitiveType('code')).toBe(true); // known without being seen
    expect(ctx.isPrimitiveType('Gadget')).toBe(false);
    expect(ctx.isDataType('Gadget')).toBe(true);
    expect(ctx.isDataType('HumanName')).toBe(true);
    expect(ctx.isDataType('Patient')).toBe(false);
    expect(ctx.isAbstractType('Resource')).toBe(true);
    expect(ctx.isAbstractType('Patient')).toBe(false);
    expect(ctx.isAbstractType('Nothing')).toBe(false);
    expect(ctx.getResourceNames()).toEqual(['Account', 'Patient', 'Resource']);
    expect(ctx.getResourceNamesAsSet().has('Patient')).toBe(true);
    ctx.see(type('Basic', { kind: 'resource' }));
    expect(ctx.getResourceNames()).toEqual(['Account', 'Basic', 'Patient', 'Resource']);
  });

  test('replaced from the same package: its type is the new one\'s', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(type('Thing', { version: '1.0.0', title: 'old' }), { id: 'p', version: '1.0.0' });
    ctx.see(type('Thing', { version: '1.0.0', title: 'new' }), { id: 'p', version: '1.0.0' });
    expect(ctx.fetchTypeDefinitions('Thing')).toHaveLength(1);
    expect(ctx.fetchTypeDefinition('Thing').title).toBe('new');
  });
});

describe('snapshots', () => {
  const diffOnly = () => profile('http://example.org/StructureDefinition/d', '1.0.0', { snapshot: undefined, differential: { element: [{ path: 'Patient' }] } });

  test('no generator: given without one, and why', () => {
    const ctx = new StructureDefinitionContext();
    ctx.see(diffOnly());
    const got = ctx.fetchStructureDefinition('http://example.org/StructureDefinition/d');
    expect(got.snapshot).toBeUndefined();
    expect(ctx.snapshotProblem(got)).toMatch(/no snapshot generator/i);
  });

  test('a generator: once, when first asked for; the one observed is not changed', () => {
    let calls = 0;
    const ctx = new StructureDefinitionContext({
      snapshotGenerator: (s, c) => {
        calls++;
        expect(c).toBe(ctx);
        return { ...s, snapshot: { element: [{ path: 'Patient' }] } };
      }
    });
    const observed = diffOnly();
    ctx.see(observed);
    expect(calls).toBe(0);
    const got = ctx.fetchStructureDefinition('http://example.org/StructureDefinition/d');
    expect(got.snapshot.element).toHaveLength(1);
    expect(observed.snapshot).toBeUndefined();
    expect(ctx.findProfile('http://example.org/StructureDefinition/d')).toBe(got);
    expect(ctx.allStructures()).toEqual([got]);
    expect(calls).toBe(1);
    expect(ctx.snapshotProblem(got)).toBeNull();
  });

  test('a generator that fails, or asks for the same one again', () => {
    const failing = new StructureDefinitionContext({ snapshotGenerator: () => { throw new Error('base not found'); } });
    failing.see(diffOnly());
    const got = failing.fetchStructureDefinition('http://example.org/StructureDefinition/d');
    expect(got.snapshot).toBeUndefined();
    expect(failing.snapshotProblem(got)).toBe('Unable to generate a snapshot for http://example.org/StructureDefinition/d: base not found');
    const loop = new StructureDefinitionContext({
      snapshotGenerator: (s, c) => {
        const again = c.fetchStructureDefinition(s.url);
        return again.snapshot ? again : { ...s, snapshot: { element: [] } };
      }
    });
    loop.see(diffOnly());
    expect(loop.fetchStructureDefinition('http://example.org/StructureDefinition/d').snapshot).toEqual({ element: [] });
  });
});

describe('the R5 core package', () => {
  let ctx = null;

  beforeAll(async () => {
    const cache = folders.subDir('terminology-cache');
    try {
      const name = await new PackageManager(['https://packages2.fhir.org/packages', 'https://packages.fhir.org'], cache).fetch('hl7.fhir.r5.core', '5.0.0');
      ctx = new StructureDefinitionContext();
      ctx.seeAll(readStructureDefinitions(path.isAbsolute(name) ? name : path.join(cache, name)), { id: 'hl7.fhir.r5.core', version: '5.0.0' });
    } catch (e) {
      // eslint-disable-next-line no-console -- says why the test passes without checking
      console.log(`structure definition context tests: hl7.fhir.r5.core#5.0.0 is not available (${e.message}) - skipped`);
    }
  }, 120000);

  test('types, resources, and snapshots', () => {
    if (!ctx) {
      return;
    }
    expect(ctx.size()).toBeGreaterThan(300);
    expect(ctx.fetchTypeDefinition('Patient').url).toBe(SD + 'Patient');
    expect(ctx.fetchTypeDefinition('Patient').snapshot.element.length).toBeGreaterThan(10);
    expect(ctx.fetchTypeDefinition('SimpleQuantity')).toBeNull(); // a profile
    expect(ctx.fetchStructureDefinition(SD + 'SimpleQuantity').derivation).toBe('constraint');
    expect(ctx.fetchStructureDefinition(SD + 'Patient|5.0.0').type).toBe('Patient');
    expect(ctx.fetchStructureDefinition(SD + 'Patient|5.0').type).toBe('Patient');
    expect(ctx.isPrimitiveType('code')).toBe(true);
    expect(ctx.isPrimitiveType('Coding')).toBe(false);
    expect(ctx.isDataType('Coding')).toBe(true);
    expect(ctx.isDataType('Patient')).toBe(false);
    expect(ctx.isAbstractType('DomainResource')).toBe(true);
    expect(ctx.isAbstractType('Patient')).toBe(false);
    const names = ctx.getResourceNames();
    expect(names).toContain('Patient');
    expect(names).toContain('Resource');
    expect(names).not.toContain('SimpleQuantity');
    expect(names.length).toBeGreaterThan(150);
    // every type has its snapshot; the package has two profiles without one (example-composition,
    // example-section-library), given as they are, with why
    const without = ctx.allStructures().filter(s => !s.snapshot);
    expect(without.every(s => s.derivation === 'constraint')).toBe(true);
    expect(without.length).toBeLessThan(5);
    for (const s of without) {
      expect(ctx.snapshotProblem(s)).toMatch(/no snapshot generator/i);
    }
    expect(ctx.fetchTypeDefinition('Observation')).toBe(ctx.fetchTypeDefinition('Observation'));
  });
});
