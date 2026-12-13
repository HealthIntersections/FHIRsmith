//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// library/fhir/element-model.js: typed nodes over a resource's JSON, against the R6 definitions.

const folders = require('../../../library/server/folder-setup');
const fhirJson = require('../../../library/fhir/fhir-json');
const { Element, Property, getChildMap, workingCode } = require('../../../library/fhir/element-model');
const { loadContext, CORE_PACKAGE } = require('../../helpers/fhirpath-sling/sling');
const { readInput } = require('../../helpers/fhirpath-sling/suite');
const { fromXml } = require('../../../library/fhir/fhir-xml');
const { BigDecimal } = require('../../../library/utils/big-decimal');
const { DateType, DateTimeType, TimeType } = require('../../../library/fhir/fhirpath/date-time');

let structures = null;
let model = null;

beforeAll(async () => {
  try {
    ({ structures, model } = await loadContext(folders.subDir('terminology-cache')));
  } catch (e) {
    // eslint-disable-next-line no-console -- says why the tests pass without checking
    console.log(`element model tests: ${CORE_PACKAGE} is not available (${e.message}) - skipped`);
  }
}, 180000);

const root = (json) => Element.fromResource(json, structures);
const names = (list) => list.map(c => c.name);

const PATIENT = {
  resourceType: 'Patient',
  id: 'p1',
  name: [{ family: 'Chalmers', given: ['Peter', null, 'James'], _given: [null, { extension: [{ url: 'http://example.org/x', valueString: 'J' }] }, null] }],
  _birthDate: { extension: [{ url: 'http://example.org/birthTime', valueDateTime: '1974-12-25T14:35:45-05:00' }] },
  deceasedBoolean: false,
  contact: [{ name: { family: 'du Marché' } }],
  contained: [{ resourceType: 'Organization', id: 'o1', name: 'Acme' }],
  madeUp: 1
};

describe('a resource', () => {
  test('the root: its type, and its children in the definition\'s order', () => {
    if (!structures) {
      return;
    }
    const p = root(PATIENT);
    expect(p.type).toBe('Patient');
    expect(p.isResource()).toBe(true);
    expect(p.parent).toBeNull();
    expect(p.getPath()).toBe('Patient');
    expect(names(p.getChildren())).toEqual(['id', 'contained', 'name', 'birthDate', 'deceased', 'contact']);
    expect(p.getUnknownProperties()).toEqual(['madeUp']);
  });

  test('the same JSON gives the same element', () => {
    if (!structures) {
      return;
    }
    const p = root(PATIENT);
    const n1 = p.getChildrenByName('name')[0];
    expect(p.getChildrenByName('name')[0]).toBe(n1);
    expect(n1.getChildrenByName('family')[0]).toBe(n1.getChildrenByName('family')[0]);
  });

  test('complex types: their definition, path and children', () => {
    if (!structures) {
      return;
    }
    const name = root(PATIENT).getChildrenByName('name')[0];
    expect(name.type).toBe('HumanName');
    expect(name.index).toBe(0);
    expect(name.getDefinition().path).toBe('Patient.name');
    expect(name.getStructure().url).toBe('http://hl7.org/fhir/StructureDefinition/Patient');
    expect(names(name.getChildren())).toEqual(['family', 'given', 'given', 'given']);
    const family = name.getChildrenByName('family')[0];
    expect(family.getDefinition().path).toBe('HumanName.family');
    expect(family.getPath()).toBe('Patient.name[0].family');
    expect(family.index).toBe(-1);
  });

  test('primitives: the value, the "_" companion, either can be missing, and the nulls that line the lists up', () => {
    if (!structures) {
      return;
    }
    const p = root(PATIENT);
    const given = p.getChildrenByName('name')[0].getChildrenByName('given');
    expect(given.map(g => [g.index, g.primitiveValue(), g.getChildren().length])).toEqual([[0, 'Peter', 0], [1, null, 1], [2, 'James', 0]]);
    expect(given[1].getPath()).toBe('Patient.name[0].given[1]');
    expect(given[1].getChildren()[0].type).toBe('Extension');
    const bd = p.getChildrenByName('birthDate')[0];
    expect(bd.type).toBe('date');
    expect(bd.isPrimitive()).toBe(true);
    expect(bd.hasValue()).toBe(false);
    expect(names(bd.getChildren())).toEqual(['extension']);
    const ext = bd.getChildren()[0];
    expect(names(ext.getChildren())).toEqual(['url', 'value']);
    expect(ext.getChildrenByName('value')[0].type).toBe('dateTime');
  });

  test('choice elements: named without [x], typed by their JSON name', () => {
    if (!structures) {
      return;
    }
    const p = root(PATIENT);
    const d = p.getChildrenByName('deceased')[0];
    expect(d.jsonName).toBe('deceasedBoolean');
    expect(d.type).toBe('boolean');
    expect(d.value).toBe(false);
    expect(d.primitiveValue()).toBe('false');
    expect(p.getChildrenByName('deceasedBoolean')).toEqual([]);
    expect(p.getChildrenByName('deceasedBoolean', true)).toEqual([d]);
  });

  test('backbone elements', () => {
    if (!structures) {
      return;
    }
    const contact = root(PATIENT).getChildrenByName('contact')[0];
    expect(contact.type).toBe('BackboneElement');
    expect(contact.getDefinition().path).toBe('Patient.contact');
    expect(contact.getChildrenByName('name')[0].getChildrenByName('family')[0].primitiveValue()).toBe('du Marché');
  });

  test('a resource in a resource is the type it says', () => {
    if (!structures) {
      return;
    }
    const p = root(PATIENT);
    const org = p.getChildrenByName('contained')[0];
    expect(org.type).toBe('Organization');
    expect(org.isResource()).toBe(true);
    expect(org.getResource()).toBe(org);
    expect(org.getChildrenByName('name')[0].getResource()).toBe(org);
    expect(org.getChildrenByName('name')[0].getRoot()).toBe(p);
    expect(org.getPath()).toBe('Patient.contained[0]');
    const bundle = root({ resourceType: 'Bundle', type: 'collection', entry: [{ resource: PATIENT }] });
    const pat = bundle.getChildrenByName('entry')[0].getChildrenByName('resource')[0];
    expect(pat.type).toBe('Patient');
    expect(pat.getChildrenByName('name')[0].getPath()).toBe('Bundle.entry[0].resource.name[0]');
  });

  test('content references: Questionnaire.item.item is an item', () => {
    if (!structures) {
      return;
    }
    const q = root({ resourceType: 'Questionnaire', status: 'draft', item: [{ linkId: '1', type: 'group', item: [{ linkId: '1.1', type: 'string', text: 'q' }] }] });
    const inner = q.getChildrenByName('item')[0].getChildrenByName('item')[0];
    expect(inner.getChildrenByName('linkId')[0].primitiveValue()).toBe('1.1');
    expect(inner.getChildrenByName('text')[0].type).toBe('string');
  });

  test('decimals keep how they were written', () => {
    if (!structures) {
      return;
    }
    const obs = root(fhirJson.parse('{"resourceType":"Observation","status":"final","code":{"text":"x"},"valueQuantity":{"value":1.50,"unit":"mg"},"component":[{"code":{"text":"y"},"valueInteger":2}]}'));
    const q = obs.getChildrenByName('value')[0];
    expect(q.type).toBe('Quantity');
    expect(q.getChildrenByName('value')[0].primitiveValue()).toBe('1.50');
    const params = root(fhirJson.parse('{"resourceType":"Parameters","parameter":[{"name":"a","valueDecimal":2.0},{"name":"b","valueDecimal":2.5}]}'));
    expect(params.getChildrenByName('parameter').map(p => p.getChildrenByName('value')[0]).map(d => [d.type, d.primitiveValue()]))
      .toEqual([['decimal', '2.0'], ['decimal', '2.5']]);
  });

  test('the narrative\'s xhtml is a primitive', () => {
    if (!structures) {
      return;
    }
    const p = root({ resourceType: 'Patient', text: { status: 'generated', div: '<div xmlns="http://www.w3.org/1999/xhtml">x</div>' } });
    const div = p.getChildrenByName('text')[0].getChildrenByName('div')[0];
    expect(div.type).toBe('xhtml');
    expect(div.isPrimitive()).toBe(true);
    expect(div.getChildren()).toEqual([]);
  });

  test('every input of the FHIRPath suite can be walked, and has no unknown properties', () => {
    if (!structures) {
      return;
    }
    for (const file of ['patient-example.xml', 'observation-example.xml', 'questionnaire-example.xml', 'bundle-document-ips.json', 'parameters-example-quantities.xml']) {
      const text = readInput(file);
      const json = file.endsWith('.json') ? fhirJson.parse(text) : fromXml(text, model);
      const unknown = [];
      const walk = (e) => {
        for (const u of e.getUnknownProperties()) {
          unknown.push(e.getPath() + '.' + u);
        }
        e.getChildren().forEach(walk);
      };
      walk(root(json));
      expect({ file, unknown }).toEqual({ file, unknown: [] });
    }
  });
});

describe('JSON of the wrong shape: the element is there, and says what\'s wrong', () => {
  const kids = (json, name) => root({ resourceType: 'Patient', ...json }).getChildrenByName(name);

  test('an object or a list where a primitive belongs: no value', () => {
    if (!structures) {
      return;
    }
    const [g] = kids({ gender: { code: 'male' } }, 'gender');
    expect([g.hasValue(), g.problem]).toEqual([false, 'The value of gender should be a code, not an object']);
    const [b] = kids({ birthDate: [['1974-12-25']] }, 'birthDate');
    expect(b.hasValue()).toBe(false);
    expect(b.problem).toBe('The value of birthDate should be a date, not a list');
  });

  test('a primitive or a list where an object belongs: no children', () => {
    if (!structures) {
      return;
    }
    const [m] = kids({ maritalStatus: 'married' }, 'maritalStatus');
    expect([m.type, m.getChildren(), m.problem]).toEqual(['CodeableConcept', [], 'The value of maritalStatus should be an object (a CodeableConcept), not a string']);
    const [n] = kids({ name: [[{ family: 'x' }]] }, 'name');
    expect(n.problem).toBe('The value of name should be an object (a HumanName), not a list');
  });

  test('a list where there should be one, and one where there should be a list', () => {
    if (!structures) {
      return;
    }
    const [n] = kids({ name: { family: 'x' } }, 'name');
    expect([n.index, n.problem, n.getChildrenByName('family')[0].primitiveValue()]).toEqual([0, 'name should be a list', 'x']);
    const g = kids({ gender: ['male', 'female'] }, 'gender');
    expect(g.map(e => [e.index, e.primitiveValue()])).toEqual([[0, 'male'], [1, 'female']]);
    expect(g[0].problem).toBe('gender should not be a list');
  });

  test('the "_" companion: not an object, or a list against a value that isn\'t', () => {
    if (!structures) {
      return;
    }
    const [g] = kids({ gender: 'male', _gender: 'x' }, 'gender');
    expect([g.primitiveValue(), g.getChildren(), g.problem]).toEqual(['male', [], 'The _gender of gender should be an object']);
    const [b] = kids({ birthDate: '1974', _birthDate: [{ id: 'b' }] }, 'birthDate');
    expect([b.primitiveValue(), b.getChildrenByName('id')[0].primitiveValue(), b.problem]).toEqual(['1974', 'b', 'birthDate should not be a list']);
    const given = root({ resourceType: 'Patient', name: [{ given: ['a', 'b'], _given: { id: 'x' } }] }).getChildrenByName('name')[0].getChildrenByName('given');
    expect(given.map(e => e.primitiveValue())).toEqual(['a', 'b']);
    expect(given[0].getChildrenByName('id')[0].primitiveValue()).toBe('x');
    expect(given[0].problem).toBe('given and _given should both be lists');
  });

  test('unknown properties in a "_" companion', () => {
    if (!structures) {
      return;
    }
    const [g] = kids({ gender: 'male', _gender: { id: 'g', madeUp: true } }, 'gender');
    expect(g.getUnknownProperties()).toEqual(['madeUp']);
  });

  test('resources: no resourceType, or one that isn\'t known', () => {
    if (!structures) {
      return;
    }
    expect(() => root({ id: 'x' })).toThrow('Not a resource: it has no resourceType');
    expect(() => root({ resourceType: 'NoSuchThing' })).toThrow('Unknown resource type NoSuchThing');
    const [c1, c2] = kids({ contained: [{ id: 'a' }, { resourceType: 'NoSuchThing', id: 'b' }] }, 'contained');
    expect([c1.type, c1.isResource(), c1.getChildrenByName('id')[0].primitiveValue()]).toEqual(['Resource', true, 'a']);
    expect([c2.type, c2.getUnknownProperties()]).toEqual(['Resource', []]);
  });
});

describe('definitions', () => {
  const sdOf = (type) => structures.fetchTypeDefinition(type);
  const edOf = (sd, path) => sd.snapshot.element.find(e => e.path === path);

  test('a type the definition profiles is read by the profile (Range.low is a SimpleQuantity)', () => {
    if (!structures) {
      return;
    }
    const r = root({ resourceType: 'Observation', status: 'final', code: { text: 'x' }, valueRange: { low: { value: 1, unit: 'mg' } } });
    const low = r.getChildrenByName('value')[0].getChildrenByName('low')[0];
    expect(low.type).toBe('Quantity');
    expect(low.getChildren().map(c => c.getStructure().url)).toEqual(['http://hl7.org/fhir/StructureDefinition/SimpleQuantity', 'http://hl7.org/fhir/StructureDefinition/SimpleQuantity']);
    // but a choice element of that type, with no profile, is read by the type
    const q = root({ resourceType: 'Observation', status: 'final', code: { text: 'x' }, valueQuantity: { value: 1 } }).getChildrenByName('value')[0];
    expect(q.getChildren()[0].getStructure().url).toBe('http://hl7.org/fhir/StructureDefinition/Quantity');
  });

  test('content references: in the same definition, and in another', () => {
    if (!structures) {
      return;
    }
    const sd = sdOf('Questionnaire');
    const local = new Property(structures, edOf(sd, 'Questionnaire.item.item'), sd);
    expect(local.typeCodes()).toEqual(['BackboneElement']);
    expect(local.getChildProperties('BackboneElement').map(p => p.getName())).toContain('linkId');
    const other = { resourceType: 'StructureDefinition', url: 'http://example.org/StructureDefinition/Thing', snapshot: { element: [{ id: 'Thing', path: 'Thing' }] } };
    const ed = { id: 'Thing.item', path: 'Thing.item', contentReference: 'http://hl7.org/fhir/StructureDefinition/Questionnaire#Questionnaire.item', base: { max: '*' } };
    const remote = new Property(structures, ed, other);
    expect(remote.getChildProperties('BackboneElement').map(p => p.definition.path)).toContain('Questionnaire.item.linkId');
    expect(getChildMap(structures, other, ed).length).toBe(getChildMap(structures, sd, edOf(sd, 'Questionnaire.item')).length);
    const bad = (ref) => () => new Property(structures, { ...ed, contentReference: ref }, other).typeCodes();
    expect(bad('Questionnaire.item')).toThrow('Illegal content reference');
    expect(bad('http://example.org/nothing#x')).toThrow('Unknown Type in content reference');
    expect(bad('#Thing.nothing')).toThrow('Unable to resolve #Thing.nothing');
  });

  test('getType: the root, one type, a choice by its JSON name, the default type, and none', () => {
    if (!structures) {
      return;
    }
    const sd = sdOf('Patient');
    expect(new Property(structures, edOf(sd, 'Patient'), sd).getType('Patient')).toBe('Patient');
    expect(new Property(structures, edOf(sd, 'Patient.gender'), sd).getType('gender')).toBe('code');
    const deceased = new Property(structures, edOf(sd, 'Patient.deceased[x]'), sd);
    expect(deceased.getType('deceasedDateTime')).toBe('dateTime');
    expect(deceased.isChoice()).toBe(true);
    expect(() => deceased.getType('alive')).toThrow('The type of alive at Patient.deceased[x] isn\'t one of boolean, dateTime');
    const withDefault = { ...edOf(sd, 'Patient.deceased[x]'), extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/elementdefinition-defaulttype', valueString: 'boolean' }] };
    expect(new Property(structures, withDefault, sd).getType('alive')).toBe('boolean');
    expect(new Property(structures, { path: 'Patient.nothing' }, sd).getType('nothing')).toBeNull();
  });

  test('the working type code: the fhir-type extension\'s, else the code', () => {
    if (!structures) {
      return;
    }
    // (Resource.id is an id: the package hacks make it so - see package-hacker.js; Element.id is a string)
    expect(workingCode(edOf(sdOf('Patient'), 'Patient.id').type[0])).toBe('id');
    expect(workingCode(edOf(sdOf('Patient'), 'Patient.contact.id').type[0])).toBe('string');
    expect(workingCode({ code: 'HumanName' })).toBe('HumanName');
  });

  test('whether an element repeats is the base definition\'s say, not a profile\'s', () => {
    if (!structures) {
      return;
    }
    const sd = sdOf('Patient');
    const name = edOf(sd, 'Patient.name');
    expect(new Property(structures, name, sd).isList()).toBe(true);
    expect(new Property(structures, { ...name, max: '1' }, sd).isList()).toBe(true);
    expect(new Property(structures, { ...name, base: undefined, max: '1' }, sd).isList()).toBe(false);
    expect(new Property(structures, edOf(sd, 'Patient.gender'), sd).isList()).toBe(false);
  });

  test('choice elements have a JSON name for each type', () => {
    if (!structures) {
      return;
    }
    const sd = sdOf('Patient');
    expect(new Property(structures, edOf(sd, 'Patient.deceased[x]'), sd).jsonNames()).toEqual([{ name: 'deceasedBoolean', type: 'boolean' }, { name: 'deceasedDateTime', type: 'dateTime' }]);
    expect(new Property(structures, edOf(sd, 'Patient.gender'), sd).jsonNames()).toEqual([{ name: 'gender', type: null }]);
  });
});

describe('System values', () => {
  test('have a System type, a value, and no definition or children', () => {
    const b = Element.system('Boolean', true);
    expect(b.isSystem()).toBe(true);
    expect(b.type).toBe('System.Boolean');
    expect(b.fhirType()).toBe('boolean');
    expect(b.systemType()).toBe('Boolean');
    expect(b.isPrimitive()).toBe(true);
    expect(b.primitiveValue()).toBe('true');
    expect(b.getChildren()).toEqual([]);
    expect(b.getDefinition()).toBeNull();
    expect(Element.system('Quantity', { value: BigDecimal.parse('1'), code: 'mg' }).isPrimitive()).toBe(false);
    expect(() => Element.system('Patient', 1)).toThrow('Unknown System type');
  });

  test('each type\'s value, and its text', () => {
    expect(Element.system('Integer', 5).primitiveValue()).toBe('5');
    expect(Element.system('Long', 5n).primitiveValue()).toBe('5');
    expect(Element.system('String', 'a b').primitiveValue()).toBe('a b');
    expect(Element.system('Decimal', BigDecimal.parse('1.50')).primitiveValue()).toBe('1.50');
    expect(Element.system('Decimal', BigDecimal.parse('1e3')).primitiveValue()).toBe('1E+3');
    expect(Element.system('Decimal', BigDecimal.parse('1e3'), '1e3').primitiveValue()).toBe('1e3');
    const d = Element.system('Date', new DateType('2015-02'));
    expect([d.fhirType(), d.primitiveValue(), d.fpValue()]).toEqual(['date', '2015-02', '@2015-02']);
    const dt = Element.system('DateTime', new DateTimeType('2015-02-04T10:00:00Z'));
    expect([dt.fhirType(), dt.fpValue()]).toEqual(['dateTime', '@2015-02-04T10:00:00Z']);
    const t = Element.system('Time', new TimeType('10:00'));
    expect([t.fhirType(), t.fpValue()]).toEqual(['time', '@T10:00']);
    expect(Element.system('Quantity', { value: BigDecimal.parse('1'), code: 'mg' }).primitiveValue()).toBeNull();
  });

  test('a value that isn\'t its type\'s', () => {
    expect(() => Element.system('Integer', 1.5)).toThrow('Not a System.Integer value');
    expect(() => Element.system('Integer', 2147483648)).toThrow('Not a System.Integer value');
    expect(() => Element.system('Decimal', 1.5)).toThrow('Not a System.Decimal value');
    expect(() => Element.system('Date', '2015')).toThrow('Not a System.Date value');
    expect(() => Element.system('Quantity', { value: 1 })).toThrow('Not a System.Quantity value');
  });
});
