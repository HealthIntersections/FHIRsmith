//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Modifier extensions in code systems (and the whole-resource check they're found by), R3's
 * codesystem-subsumes, and the child exists filter (B18).
 *
 * There's nowhere in a terminology resource where a modifier extension doesn't matter: each one is
 * either understood (only on the element it's understood on) or the resource is refused (422).
 * R3's codesystem-subsumes says a concept also subsumes a code declared elsewhere - an is-a link -
 * so it's understood: the conversion from R3 makes it a child property, which the hierarchy uses.
 */

const { CodeSystem } = require('../../tx/library/codesystem');
const { FhirCodeSystemProvider } = require('../../tx/cs/cs-cs');
const { OperationContext } = require('../../tx/operation-context');
const { Extensions } = require('../../tx/library/extensions');
const { STORED_CONCEPTS } = require('../../tx/library/stored-concepts');
const { TestUtilities } = require('../test-utilities');

const MOD = [{ url: 'http://example.org/fhir/StructureDefinition/unknown-modifier', valueString: 'x' }];
const SUBSUMES = 'http://hl7.org/fhir/StructureDefinition/codesystem-subsumes';

function cs(extra = {}, concepts = null) {
  return { resourceType: 'CodeSystem', url: 'http://example.org/cs/m', version: '1', status: 'active', content: 'complete',
    hierarchyMeaning: 'is-a', ...extra,
    concept: concepts || [{ code: 'A', display: 'A', concept: [{ code: 'A1', display: 'A1' }] }, { code: 'B', display: 'B' }] };
}

describe('modifier extensions in code systems', () => {
  let opContext;

  beforeAll(async () => {
    opContext = new OperationContext('en-US', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
  });

  test('a code system with one it doesn\'t understand can\'t be used: 422, with the element', () => {
    const json = cs({}, [{ code: 'A', display: 'A', concept: [{ code: 'A1', display: 'A1', modifierExtension: MOD }] }]);
    let error = null;
    try {
      FhirCodeSystemProvider.create(opContext, new CodeSystem(json), []);
    } catch (e) {
      error = e;
    }
    expect(error).not.toBeNull();
    expect(error.statusCode).toBe(422);
    expect(error.msgId).toBe('CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN');
    expect(error.path).toBe('CodeSystem.concept[0].concept[0]');
    expect(error.message).toContain('unknown-modifier');
  });

  test('so can\'t a supplement with one, whatever it supplements', () => {
    const supplement = new CodeSystem({ resourceType: 'CodeSystem', url: 'http://example.org/cs/m-sup', version: '1', status: 'active',
      content: 'supplement', supplements: 'http://example.org/cs/m', concept: [{ code: 'A', designation: [{ language: 'de', value: 'A-de' }], modifierExtension: MOD }] });
    let error = null;
    try {
      FhirCodeSystemProvider.create(opContext, new CodeSystem(cs()), [supplement]);
    } catch (e) {
      error = e;
    }
    expect(error).not.toBeNull();
    expect(error.msgId).toBe('CODESYSTEM_MODIFIER_EXTENSION_UNKNOWN');
    expect(error.path).toBe('CodeSystem.concept[0]');
  });

  test('a code system with none is used', () => {
    expect(FhirCodeSystemProvider.create(opContext, new CodeSystem(cs()), [])).toBeDefined();
  });

  describe('R3\'s codesystem-subsumes is a child property', () => {
    // B is also under A, said R3's way (on A)
    const r3 = () => cs({}, [{ code: 'A', display: 'A', modifierExtension: [{ url: SUBSUMES, valueCode: 'B' }], concept: [{ code: 'A1', display: 'A1' }] },
      { code: 'B', display: 'B' }]);

    test('the conversion from R3 makes it a declared child property', () => {
      const r5 = new CodeSystem(r3(), '3.0.2').jsonObj;
      expect(r5.concept[0].modifierExtension).toBeUndefined();
      expect(r5.concept[0].property).toEqual([{ code: 'child', valueCode: 'B' }]);
      expect(r5.property).toHaveLength(1);
      expect(r5.property[0].uri).toBe('http://hl7.org/fhir/concept-properties#child');
    });

    test('so A subsumes B, and the code system can be used', async () => {
      const provider = FhirCodeSystemProvider.create(opContext, new CodeSystem(r3(), '3.0.2'), []);
      expect(await provider.subsumesTest('A', 'B')).toBe('subsumes');
      expect(await provider.subsumesTest('B', 'A')).toBe('subsumed-by');
    });

    test('a code system that already declares child keeps its code for it', () => {
      const json = r3();
      json.property = [{ code: 'kid', uri: 'http://hl7.org/fhir/concept-properties#child', type: 'code' }];
      const r5 = new CodeSystem(json, '3.0.2').jsonObj;
      expect(r5.property).toHaveLength(1);
      expect(r5.concept[0].property).toEqual([{ code: 'kid', valueCode: 'B' }]);
    });

    test('it is not understood on anything but R3 content', () => {
      expect(() => FhirCodeSystemProvider.create(opContext, new CodeSystem(r3(), '4.0.1'), [])).toThrow('isn\'t understood');
    });
  });

  describe('child exists (B18)', () => {
    async function codes(json, value) {
      const provider = FhirCodeSystemProvider.create(opContext, new CodeSystem(json), []);
      const filterContext = await provider.getPrepContext(true);
      const results = await provider.filter(filterContext, true, 'child', 'exists', value);
      const out = [];
      results.reset();
      while (await provider.filterMore(filterContext, results)) {
        out.push((await provider.filterConcept(filterContext, results)).code);
      }
      return out.sort();
    }

    test('with no child property declared: the leaves, and those with children', async () => {
      expect(await codes(cs(), 'false')).toEqual(['A1', 'B']);
      expect(await codes(cs(), 'true')).toEqual(['A']);
    });

    test('a declared concept-properties#child property is the same thing', async () => {
      const json = cs({ property: [{ code: 'child', uri: 'http://hl7.org/fhir/concept-properties#child', type: 'code' }] });
      expect(await codes(json, 'false')).toEqual(['A1', 'B']);
      expect(await codes(json, 'true')).toEqual(['A']);
    });

    test('children given by the child property count too', async () => {
      const json = cs({ property: [{ code: 'child', uri: 'http://hl7.org/fhir/concept-properties#child', type: 'code' }] },
        [{ code: 'A', display: 'A', property: [{ code: 'child', valueCode: 'B' }] }, { code: 'B', display: 'B' }]);
      expect(await codes(json, 'true')).toEqual(['A']);
      expect(await codes(json, 'false')).toEqual(['B']);
    });

    test('a child property of the code system\'s own (another uri) is filtered as that property', async () => {
      const json = cs({ property: [{ code: 'child', uri: 'http://example.org/props#child', type: 'string' }] },
        [{ code: 'A', display: 'A', concept: [{ code: 'A1', display: 'A1' }] }, { code: 'B', display: 'B', property: [{ code: 'child', valueString: 'x' }] }]);
      expect(await codes(json, 'true')).toEqual(['B']);
    });
  });
});

describe('Extensions.checkNoModifiersAnywhere', () => {
  const EQUIVALENCE = 'http://hl7.org/fhir/1.0/StructureDefinition/extension-ConceptMap.element.target.equivalence';
  const KNOWN = [['ConceptMap.group.element.target', EQUIVALENCE]];
  const map = (where) => {
    const target = { code: 'B1', relationship: 'equivalent' };
    const element = { code: 'A1', target: [target] };
    (where === 'target' ? target : element).modifierExtension = [{ url: EQUIVALENCE, valueCode: 'equal' }];
    return { resourceType: 'ConceptMap', group: [{ element: [element] }] };
  };

  test('a known modifier extension is understood on the element it\'s known on', () => {
    expect(() => Extensions.checkNoModifiersAnywhere(map('target'), 'X', 'concept map', 'u', KNOWN)).not.toThrow();
  });

  test('and nowhere else', () => {
    expect(() => Extensions.checkNoModifiersAnywhere(map('element'), 'X', 'concept map', 'u', KNOWN)).toThrow('ConceptMap.group[0].element[0] has a modifier');
  });

  test('a parameter, or a part of one, with a modifier extension is refused (400), and the resources in parameters aren\'t walked', () => {
    const MODX = [{ url: 'http://example.org/fhir/StructureDefinition/unknown-modifier' }];
    let error = null;
    try {
      Extensions.checkNoParameterModifiers({ resourceType: 'Parameters', parameter: [{ name: 'a', valueString: 'x' },
        { name: 'b', part: [{ name: 'c', modifierExtension: MODX, valueString: 'y' }] }] });
    } catch (e) {
      error = e;
    }
    expect(error).not.toBeNull();
    expect(error.statusCode).toBe(400);
    expect(error.path).toBe('Parameters.parameter[1].part[0]');
    expect(error.msgId).toBe('PARAMETERS_MODIFIER_EXTENSION_UNKNOWN');
    expect(() => Extensions.checkNoParameterModifiers({ resourceType: 'Parameters', parameter: [
      { name: 'tx-resource', resource: { resourceType: 'CodeSystem', modifierExtension: MODX } }] })).not.toThrow();
  });

  test('the concepts of an include held in a database aren\'t read', () => {
    const include = { system: 'http://example.org/cs' };
    include[STORED_CONCEPTS] = { count: 1, lookup: () => null };
    Object.defineProperty(include, 'concept', { enumerable: true, get() { throw new Error('read the stored concepts'); } });
    const vs = { resourceType: 'ValueSet', compose: { include: [include] } };
    expect(() => Extensions.checkNoModifiersAnywhere(vs, 'X', 'value set', 'u')).not.toThrow();
  });
});
