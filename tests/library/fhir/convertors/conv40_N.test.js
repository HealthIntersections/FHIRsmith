//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

/**
 * Tests for R4 <-> R6 conversion (library/fhir/convertors/conv40_N, over the transpiled Java
 * convertors in library/fhir/convertors/java) beyond the round trip cases:
 * the ports of org.hl7.fhir.convertors' ConceptMapEquivalence40_NTest and
 * CrossVersionDatatype40_NTest (on a ConceptMap, where Java uses an Organization: the
 * machinery is the same), and what the JS convertors promise that Java's don't need to (the
 * output shares nothing with the input, the input isn't changed, decimals keep their precision).
 */

const fhirJson = require('../../../../library/fhir/fhir-json');
const { VersionConvertor_40_N } = require('../../../../library/fhir/convertors/conv40_N/VersionConvertor_40_N');
const { BaseAdvisor_40_N } = require('../../../../library/fhir/convertors/advisors/BaseAdvisor_40_N');
const C = require('../../../../library/fhir/convertors/java/VersionConvertorConstants');
const { FHIRException } = require('../../../../library/fhir/convertors/conversion-support');
const CrossVersionElements40_N = require('../../../../library/fhir/convertors/java/conv40_N/datatypes40_N/special40_N/CrossVersionElements40_N');
const Reference40_N = require('../../../../library/fhir/convertors/java/conv40_N/datatypes40_N/special40_N/Reference40_N');
const CodeableConcept40_N = require('../../../../library/fhir/convertors/java/conv40_N/datatypes40_N/general40_N/CodeableConcept40_N');
const Utilities40_N = require('../../../../library/fhir/convertors/java/conv40_N/datatypes40_N/Utilities40_N');
const Decimal40_N = require('../../../../library/fhir/convertors/java/conv40_N/datatypes40_N/primitive40_N/Decimal40_N');
const { conversionModels, canonicalJson, markPrimitives } = require('./convertor-test-support');

let models;
let convertor;

beforeAll(async () => {
  models = await conversionModels();
  convertor = new VersionConvertor_40_N(models);
}, 180000);

// Calling a transpiled convertor function directly: it works on the runtime's views of the Java
// model objects (library/fhir/convertors/java/runtime), so the values go in as views, and come
// out as JSON. A primitive is its holder ({ value, id, extension }); a typed value is { type, v }
function java(f) {
  return convertor.within(J => f({
    obj: (ver, key, json) => J.wrap(ver, key, json),
    prim: (ver, type, h) => new J.JPrim(ver, type, { ...h }),
    typed: (ver, tv) => (models[ver].isPrimitive(tv.type) ? new J.JPrim(ver, tv.type, { ...tv.v }) : J.obj(ver, tv.type, tv.v)),
    json: x => (x instanceof J.JPrim ? holder(x.h) : J.prune(J.raw(x), x.__ver)),
    typedJson: x => ({ type: x.fhirType(), v: x instanceof J.JPrim ? holder(x.h) : J.prune(J.raw(x), x.__ver) })
  }));
}

// a primitive's holder, as JSON-ish (no text, nothing undefined)
function holder(h) {
  const res = {};
  for (const k of ['id', 'value', 'extension']) {
    if (h[k] !== undefined && h[k] !== null && !(Array.isArray(h[k]) && h[k].length === 0)) {
      res[k] = h[k];
    }
  }
  return res;
}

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

describe('the Quantity profiles keep their elements (copyQuantity)', () => {
  const ext = n => ({ id: 'e' + n, extension: [{ url: 'http://example.org/fhir/StructureDefinition/roundtrip-element', valueString: 'e' + n }] });
  const quantity = () => ({ value: 3, _value: ext(1), comparator: '<', _comparator: ext(2), unit: 'd', _unit: ext(3), system: 'http://unitsofmeasure.org', _system: ext(4), code: 'd', _code: ext(5) });

  test.each(['Age', 'Count', 'Distance', 'Duration', 'Quantity'])('%s, both ways', type => {
    const r6 = convertor.convertTypeToR6({ type, v: quantity() });
    expect(r6.type).toBe(type);
    expect(canonicalJson(r6.v)).toEqual(canonicalJson(quantity()));
    const r4 = convertor.convertTypeToR4({ type, v: quantity() });
    expect(canonicalJson(r4.v)).toEqual(canonicalJson(quantity()));
  });
});

describe('the FHIR type codes keep their elements (Utilities40_N.convertType)', () => {
  const r4Values = {
    DataRequirement: () => ({
      type: 'Patient', profile: ['http://example.org/p'], subjectCodeableConcept: { text: 'subject' }, mustSupport: ['name'],
      codeFilter: [{ path: 'code', valueSet: 'http://example.org/vs', code: [{ system: 'http://example.org/cs', code: 'a' }] }],
      dateFilter: [{ path: 'date', valueDuration: { value: 1, unit: 'd' } }, { searchParam: 'date', valueDateTime: '2020-01-01' }],
      limit: 3, sort: [{ path: 'date', direction: 'descending' }]
    }),
    // an R4 type R6 doesn't have: the R4 code is kept in an extension
    'DataRequirement (Media)': () => ({ type: 'Media' }),
    ParameterDefinition: () => ({ name: 'p', use: 'in', min: 0, max: '*', documentation: 'doc', type: 'Patient', profile: 'http://example.org/p' }),
    TriggerDefinition: () => ({
      type: 'data-changed', name: 'trigger', timingDate: '2020-01-01',
      data: [{ type: 'Observation', codeFilter: [{ path: 'code' }] }],
      condition: { description: 'd', name: 'c', language: 'text/fhirpath', expression: 'true' }
    })
  };
  const r6Values = {
    DataRequirement: () => ({
      type: 'Patient', subjectReference: { reference: 'Group/g' },
      valueFilter: [{ path: 'value', comparator: 'gt', valueInteger: 3 }], limit: 2
    }),
    ParameterDefinition: () => ({ name: 'p', use: 'out', min: 1, max: '1', type: 'string' }),
    TriggerDefinition: () => ({
      type: 'named-event', name: 'trigger', code: { text: 'code' }, subscriptionTopic: 'http://example.org/topic',
      data: [{ type: 'Observation' }]
    })
  };

  test.each(Object.keys(r4Values))('%s from R4, with every primitive marked', name => {
    const type = name.split(' ')[0];
    const src = markPrimitives(models.r4, type, r4Values[name]());
    const back = convertor.convertTypeToR4(convertor.convertTypeToR6({ type, v: src }));
    expect(canonicalJson(back.v)).toEqual(canonicalJson(markPrimitives(models.r4, type, r4Values[name]())));
  });

  test.each(Object.keys(r6Values))('%s from R6, with every primitive marked', type => {
    const src = markPrimitives(models.r6, type, r6Values[type]());
    const back = convertor.convertTypeToR6(convertor.convertTypeToR4({ type, v: src }));
    expect(canonicalJson(back.v)).toEqual(canonicalJson(markPrimitives(models.r6, type, r6Values[type]())));
  });

  test('a type R6 doesn\'t have becomes the R6 type, with the R4 one in an extension', () => {
    const r6 = convertor.convertTypeToR6({ type: 'DataRequirement', v: { type: 'Media' } });
    expect(r6.v.type).toBe('DocumentReference');
    expect(r6.v._type.extension).toEqual([{ url: C.EXT_OPDEF_ORIGINAL_TYPE, valueCode: 'Media' }]);
  });
});

describe('a primitive type R4 doesn\'t have, in a choice (integer64)', () => {
  // Task.input.value[x] can be an integer64 in R6, which R4 doesn't have: it goes to R4 as a
  // string in the 5.0 extension, marked with its type, and comes back as the integer64
  test('an R6 Task.input.valueInteger64 keeps its id and extensions through R4', () => {
    const src = markPrimitives(models.r6, 'Task.input', { type: { text: 't' }, valueInteger64: '12345678901' });
    const [r4, back] = java(j => {
      const r4v = j.obj('r4', 'Task.input', {});
      const backV = j.obj('r6', 'Task.input', {});
      CrossVersionElements40_N.elementsToExtensionsForPath(j.obj('r6', 'Task.input', src), 'Task.input', r4v.getExtension(), '5.0', 'value');
      CrossVersionElements40_N.extensionsToElementsForPath(r4v.getExtension(), backV, 'Task.input', '5.0', 'value');
      return [j.json(r4v), j.json(backV)];
    });
    const ext = r4.extension[0];
    expect(ext.valueString).toBe('12345678901');
    expect(ext._valueString.extension.map(e => e.url)).toContain(C.EXT_ORIGINAL_DATATYPE);
    expect(canonicalJson(back)).toEqual(canonicalJson({ valueInteger64: src.valueInteger64, _valueInteger64: src._valueInteger64 }));
  });
});

describe('a Reference in R4 that is a canonical in R6 (Reference40_N)', () => {
  // e.g. ActivityDefinition.observationRequirement, TestScript.profile, Device.definition
  const url = 'http://hl7.org/fhir/4.0/StructureDefinition/extension-ActivityDefinition.observationRequirement';
  const toCanonical = ref => java(j => j.json(Reference40_N.convertReferenceToCanonical(j.obj('r4', 'Reference', ref), url)));
  const there = ref => java(j => j.json(Reference40_N.convertCanonicalToReference(Reference40_N.convertReferenceToCanonical(j.obj('r4', 'Reference', ref), url), url)));

  test('a Reference with every primitive marked comes back whole', () => {
    const ref = () => markPrimitives(models.r4, 'Reference', { reference: 'http://example.org/ObservationDefinition/o', type: 'ObservationDefinition', display: 'o' });
    expect(canonicalJson(there(ref()))).toEqual(canonicalJson(ref()));
  });

  test('a plain Reference is just the canonical, with its display in the display extension', () => {
    const ref = { id: 'r', reference: 'http://example.org/ObservationDefinition/o', display: 'o', extension: [{ url: 'http://example.org/e', valueString: 'x' }] };
    const canonical = toCanonical(ref);
    expect(canonical).toEqual({ id: 'r', value: 'http://example.org/ObservationDefinition/o',
      extension: [{ url: 'http://example.org/e', valueString: 'x' }, { url: Reference40_N.EXT_DISPLAY, valueString: 'o' }] });
    expect(canonicalJson(there(ref))).toEqual(canonicalJson(ref));
  });
});

describe('an R4 primitive that is part of an R6 datatype keeps its id and extensions there', () => {
  const ext = n => ({ id: 'e' + n, extension: [{ url: 'http://example.org/fhir/StructureDefinition/roundtrip-element', valueString: 'e' + n }] });
  const ccUrl = 'http://hl7.org/fhir/6.0/StructureDefinition/extension-Goal.lifecycleStatusReason';
  const doseUrl = 'http://hl7.org/fhir/6.0/StructureDefinition/extension-Immunization.protocolApplied.doseNumber';

  test('an R4 string with an id and extensions comes back from its R6 concept (with no copy of the concept)', () => {
    const src = { value: 'reason', ...ext(1) };
    const r6 = java(j => j.json(CodeableConcept40_N.convertStringToCodeableConcept(j.prim('r4', 'string', src), ccUrl)));
    expect(r6).toEqual({ text: 'reason', _text: ext(1) });
    const back = java(j => j.json(CodeableConcept40_N.convertCodeableConceptToString(j.obj('r6', 'CodeableConcept', r6), ccUrl)));
    expect(back).toEqual(src);
  });

  test('an R6 concept with codings goes to R4 whole, and comes back', () => {
    const src = { id: 'c', coding: [{ system: 'http://example.org/cs', code: 'a' }], text: 'reason', _text: ext(2) };
    const r4 = java(j => j.json(CodeableConcept40_N.convertCodeableConceptToString(j.obj('r6', 'CodeableConcept', src), ccUrl)));
    expect(r4.value).toBe('reason');
    expect(r4.extension.map(e => e.url)).toContain(ccUrl);
    expect(canonicalJson(java(j => j.json(CodeableConcept40_N.convertStringToCodeableConcept(j.prim('r4', 'string', r4), ccUrl))))).toEqual(canonicalJson(src));
  });

  test('an R4 positiveInt with an id and extensions comes back from its R6 concept (with no copy of the concept)', () => {
    const src = { type: 'positiveInt', v: { value: 2, ...ext(3) } };
    const r6 = java(j => j.json(Utilities40_N.convertPositiveIntOrStringToCodeableConcept(j.typed('r4', src), doseUrl)));
    expect(r6.text).toBe('2');
    const back = java(j => j.typedJson(Utilities40_N.convertCodeableConceptToPositiveIntOrString(j.obj('r6', 'CodeableConcept', r6), doseUrl)));
    expect(back).toEqual(src);
  });

  test('an R6 dose concept whose text has an id and extensions goes to R4 whole, and comes back', () => {
    const src = { text: '2', _text: ext(4) };
    const r4 = java(j => j.typedJson(Utilities40_N.convertCodeableConceptToPositiveIntOrString(j.obj('r6', 'CodeableConcept', src), doseUrl)));
    expect(r4.v.value).toBe('2');
    expect(canonicalJson(java(j => j.json(Utilities40_N.convertPositiveIntOrStringToCodeableConcept(j.typed('r4', r4), doseUrl))))).toEqual(canonicalJson(src));
  });

  test('an R4 decimal that is an R6 Quantity keeps its id and extensions on the value (with no copy of the Quantity)', () => {
    const url = 'http://hl7.org/fhir/5.0/StructureDefinition/extension-ClaimResponse.item.adjudication.quantity';
    const src = { value: 2.5, ...ext(5) };
    const r6 = java(j => j.json(Decimal40_N.convertDecimalToQuantity(j.prim('r4', 'decimal', src), url)));
    expect(r6).toEqual({ value: 2.5, _value: ext(5) });
    expect(java(j => j.json(Decimal40_N.convertQuantityToDecimal(j.obj('r6', 'Quantity', r6), url)))).toEqual(src);
    // a Quantity with units goes whole
    const q = { value: 2.5, unit: 'mg' };
    const r4 = java(j => j.json(Decimal40_N.convertQuantityToDecimal(j.obj('r6', 'Quantity', q), url)));
    expect(r4.extension[0].url).toBe(url);
    expect(java(j => j.json(Decimal40_N.convertDecimalToQuantity(j.prim('r4', 'decimal', r4), url)))).toEqual(q);
  });

  test('an R6 dose concept with codings goes to R4 whole, and comes back', () => {
    const src = { id: 'c', coding: [{ system: 'http://example.org/cs', code: 'two' }], text: 'second' };
    const r4 = java(j => j.typedJson(Utilities40_N.convertCodeableConceptToPositiveIntOrString(j.obj('r6', 'CodeableConcept', src), doseUrl)));
    expect(r4.type).toBe('string');
    expect(canonicalJson(java(j => j.json(Utilities40_N.convertPositiveIntOrStringToCodeableConcept(j.typed('r4', r4), doseUrl))))).toEqual(canonicalJson(src));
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

  // (Invoice: R4 has it, the convertors don't; Ingredient: R6 has it, the convertors don't - as in Java)
  test('a resource type the convertors don\'t handle fails, as in Java', () => {
    expect(() => convertor.convertResourceToR6({ resourceType: 'Invoice' })).toThrow(FHIRException);
    expect(() => convertor.convertResourceToR6({ resourceType: 'Invoice' })).toThrow('The resource Invoice cannot be converted from R4 to RN');
    expect(() => convertor.convertResourceToR4({ resourceType: 'Ingredient' })).toThrow('The resource Ingredient cannot be converted from RN to R4');
  });

  test('with failFast off, a resource type the convertors don\'t handle is null', () => {
    const lenient = new VersionConvertor_40_N(models, new BaseAdvisor_40_N(false));
    expect(lenient.convertResourceToR6({ resourceType: 'Invoice' })).toBeNull();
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
