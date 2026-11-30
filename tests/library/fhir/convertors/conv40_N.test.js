//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Tests for R4 <-> R6 conversion (library/fhir/convertors/conv40_N) beyond the round trip cases:
 * the ports of org.hl7.fhir.convertors' ConceptMapEquivalence40_NTest and
 * CrossVersionDatatype40_NTest (on a ConceptMap, where Java uses an Organization: the
 * machinery is the same), and what the JS convertors promise that Java's don't need to (the
 * output shares nothing with the input, the input isn't changed, decimals keep their precision).
 */

const fhirJson = require('../../../../library/fhir/fhir-json');
const { VersionConvertor_40_N } = require('../../../../library/fhir/convertors/conv40_N/VersionConvertor_40_N');
const { BaseAdvisor_40_N } = require('../../../../library/fhir/convertors/advisors/BaseAdvisor_40_N');
const C = require('../../../../library/fhir/convertors/VersionConvertorConstants');
const { FHIRException } = require('../../../../library/fhir/convertors/conversion-support');
const { conversionModels, canonicalJson } = require('./convertor-test-support');

let models;
let convertor;

beforeAll(async () => {
  models = await conversionModels();
  convertor = new VersionConvertor_40_N(models);
}, 180000);

// every object and array in a value
function containers(v, out = new Set()) {
  if (v && typeof v === 'object') {
    out.add(v);
    for (const x of Array.isArray(v) ? v : Object.values(v)) {
      containers(x, out);
    }
  }
  return out;
}

describe('ConceptMap equivalence (ConceptMapEquivalence40_NTest)', () => {
  function mapWith(equivalence) {
    return {
      resourceType: 'ConceptMap',
      group: [{
        source: 'http://example.org/cs',
        target: 'http://example.org/cs',
        element: [{ code: 'child', target: [{ code: 'parent', equivalence }] }]
      }]
    };
  }

  // unmatched is left out: it becomes element.noMap, not a target, so it never goes through the
  // relationship conversion
  test.each(['relatedto', 'equivalent', 'equal', 'wider', 'subsumes', 'narrower', 'specializes', 'inexact', 'disjoint'])(
    'the equivalence extension is only added when the relationship loses it: %s', equivalence => {
      const r4 = mapWith(equivalence);
      const r6 = convertor.convertResourceToR6(r4);
      const target = r6.group[0].element[0].target[0];
      // the five the R6 relationship gives back unchanged; the rest need the extension
      const lossless = ['relatedto', 'equivalent', 'wider', 'narrower', 'disjoint'].includes(equivalence);
      expect((target.modifierExtension || []).some(e => e.url === C.EXT_OLD_CONCEPTMAP_EQUIVALENCE)).toBe(!lossless);
      const back = convertor.convertResourceToR4(r6);
      expect(canonicalJson(back)).toEqual(canonicalJson(mapWith(equivalence)));
    });
});

describe('cross-version datatypes (CrossVersionDatatype40_NTest)', () => {
  const TZ = 'http://hl7.org/fhir/StructureDefinition/timezone';

  function host(url, value) {
    return { resourceType: 'ConceptMap', name: 'Test', status: 'draft', extension: [{ url, ...value }] };
  }

  test('an Availability extension value round trips through R4', () => {
    const src = host('http://example.org/availability', {
      valueAvailability: {
        availableTime: [{
          daysOfWeek: ['mon', 'tue'],
          availableStartTime: '09:00:00',
          _availableStartTime: { extension: [{ url: TZ, valueCode: 'America/New_York' }] },
          availableEndTime: '17:00:00'
        }],
        notAvailableTime: [{ description: 'Christmas', during: { start: '2026-12-25' } }]
      }
    });
    const r4 = convertor.convertResourceToR4(src);
    const ext = r4.extension.find(e => e.url === 'http://example.org/availability');
    expect(Object.keys(ext).some(k => k.startsWith('value'))).toBe(false); // R4 has no Availability, so there's no value
    expect(ext.extension.find(e => e.url === C.EXT_ORIGINAL_DATATYPE).valueCode).toBe('Availability');
    expect(ext.extension.find(e => e.url === 'availableTime').extension.filter(e => e.url === 'daysOfWeek')).toHaveLength(2);
    const back = convertor.convertResourceToR6(r4);
    expect(canonicalJson(back)).toEqual(canonicalJson(src));
  });

  test('a CodeableReference extension value round trips through R4', () => {
    const src = host('http://example.org/cr', { valueCodeableReference: { concept: { text: 'a concept' }, reference: { reference: 'Patient/p1' } } });
    const r4 = convertor.convertResourceToR4(src);
    const ext = r4.extension.find(e => e.url === 'http://example.org/cr');
    expect(ext.extension.find(e => e.url === 'concept').valueCodeableConcept).toEqual({ text: 'a concept' });
    expect(ext.extension.find(e => e.url === 'reference').valueReference).toEqual({ reference: 'Patient/p1' });
    expect(canonicalJson(convertor.convertResourceToR6(r4))).toEqual(canonicalJson(src));
  });

  test('an integer64 extension value round trips through R4, as a string marked with its type', () => {
    const src = host('http://example.org/big', { valueInteger64: '9007199254740993' });
    const r4 = convertor.convertResourceToR4(src);
    const ext = r4.extension.find(e => e.url === 'http://example.org/big');
    expect(ext.valueString).toBe('9007199254740993');
    expect(ext._valueString.extension).toEqual([{ url: C.EXT_ORIGINAL_DATATYPE, valueCode: 'integer64' }]);
    expect(canonicalJson(convertor.convertResourceToR6(r4))).toEqual(canonicalJson(src));
  });
});

describe('what the JS convertors promise', () => {
  const r4Text = JSON.stringify({
    resourceType: 'ConceptMap',
    id: 'x',
    meta: { profile: ['http://example.org/p'], tag: [{ system: 'http://example.org/t', code: 't' }] },
    extension: [{ url: 'http://example.org/e', valueCodeableConcept: { coding: [{ system: 'http://example.org/cs', code: 'a' }] } }],
    identifier: { system: 'http://example.org/ids', value: '1' },
    status: 'active',
    useContext: [{ code: { system: 'http://terminology.hl7.org/CodeSystem/usage-context-type', code: 'age' }, valueQuantity: { value: 1.0, unit: 'a' } },
      { code: { system: 'http://terminology.hl7.org/CodeSystem/usage-context-type', code: 'age' }, valueRange: { low: { value: 2.50 }, high: { value: 10.000 } } }],
    group: [{ source: 'http://example.org/s', sourceVersion: '1', element: [{ code: 'a', target: [{ code: 'b', equivalence: 'equal' }] }] }]
  }).replace('"value":1,', '"value":1.0,').replace('"value":2.5}', '"value":2.50}').replace('"value":10}', '"value":10.000}');

  test('the output shares no objects or arrays with the input, both ways', () => {
    const src = fhirJson.parse(r4Text);
    const r6 = convertor.convertResourceToR6(src);
    const inSrc = containers(src);
    expect([...containers(r6)].filter(o => inSrc.has(o))).toEqual([]);
    const back = convertor.convertResourceToR4(r6);
    const inR6 = containers(r6);
    expect([...containers(back)].filter(o => inR6.has(o))).toEqual([]);
  });

  test('the input isn\'t changed', () => {
    const src = fhirJson.parse(r4Text);
    const before = canonicalJson(src);
    const r6 = convertor.convertResourceToR6(src);
    expect(canonicalJson(src)).toEqual(before);
    const r6Before = canonicalJson(r6);
    convertor.convertResourceToR4(r6);
    expect(canonicalJson(r6)).toEqual(r6Before);
  });

  test('decimals keep their precision, both ways', () => {
    const r6 = convertor.convertResourceToR6(fhirJson.parse(r4Text));
    const r6Text = fhirJson.stringify(r6);
    expect(r6Text).toContain('"value":1.0,');
    expect(r6Text).toContain('"value":2.50');
    expect(r6Text).toContain('"value":10.000');
    const back = fhirJson.stringify(convertor.convertResourceToR4(fhirJson.parse(r6Text)));
    expect(back).toContain('"value":1.0,');
    expect(back).toContain('"value":2.50');
    expect(back).toContain('"value":10.000');
  });

  test('a resource type that isn\'t ported fails, as Java fails for one it doesn\'t handle', () => {
    expect(() => convertor.convertResourceToR6({ resourceType: 'Patient' })).toThrow(FHIRException);
    expect(() => convertor.convertResourceToR6({ resourceType: 'Patient' })).toThrow('The resource Patient cannot be converted from R4 to RN');
    expect(() => convertor.convertResourceToR4({ resourceType: 'Patient' })).toThrow('The resource Patient cannot be converted from RN to R4');
  });

  test('with failFast off, a resource type that isn\'t ported is null', () => {
    const lenient = new VersionConvertor_40_N(models, new BaseAdvisor_40_N(false));
    expect(lenient.convertResourceToR6({ resourceType: 'Patient' })).toBeNull();
  });

  test('an advisor can leave extensions out, and convert them itself', () => {
    class Advisor extends BaseAdvisor_40_N {
      ignoreExtensionUrl(url) {
        return url === 'http://example.org/drop';
      }
      useAdvisorForExtension(ext) {
        return ext.url === 'http://example.org/mine';
      }
      handleExtension(src, tgt, to) {
        tgt.url = src.url;
        tgt.valueString = 'handled to ' + to;
      }
    }
    const c = new VersionConvertor_40_N(models, new Advisor());
    const r6 = c.convertResourceToR6({
      resourceType: 'ConceptMap',
      extension: [{ url: 'http://example.org/drop', valueString: 'x' }, { url: 'http://example.org/mine', valueString: 'y' }, { url: 'http://example.org/keep', valueString: 'z' }]
    });
    expect(r6.extension).toEqual([{ url: 'http://example.org/mine', valueString: 'handled to R6' }, { url: 'http://example.org/keep', valueString: 'z' }]);
  });

  test('the models are required', () => {
    expect(() => new VersionConvertor_40_N({ r4: models.r4 })).toThrow('The R4, R5 and R6 models are needed');
  });
});
