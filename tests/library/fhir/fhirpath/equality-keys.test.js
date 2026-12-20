//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// isDistinct(), distinct(), union, intersect(), exclude(), subsetOf() and supersetOf() use
// equalityKeys() (a set of keys) when every item is a primitive that isn't a date: the answers
// must be those of comparing every pair with doEquals(), which is what they do otherwise

const { testStructures } = require('../../../helpers/fhir-structures');
const { FHIRPathEngine } = require('../../../../library/fhir/fhirpath/fhirpath-engine');
const { Element } = require('../../../../library/fhir/element-model');

let structures;
let root;

beforeAll(async () => {
  structures = await testStructures('r4');
  root = Element.fromResource({
    resourceType: 'Patient', gender: 'male', active: true, multipleBirthInteger: 1,
    name: [{ family: 'a', given: ['a', 'b', 'male', '1', '1.0'] }],
    telecom: [{ value: 'b' }, { value: '100' }]
  }, structures);
}, 120000);

const COLLECTIONS = [
  "'a'.combine('b').combine('a')",
  "'a'.combine('A')",
  "Patient.name.given.combine(Patient.gender)",
  "Patient.name.given.combine('male')",
  "Patient.gender.combine('male')",
  "1.combine(1.0).combine(1.00)",
  "1.combine('1')",
  "1.0.combine('1')",
  "1.0.combine('1.0')",
  "1.5.combine(1.50).combine('1.5')",
  "1e2.combine(100).combine(100.0)",
  "0.0.combine(-0.0).combine(0)",
  "true.combine('true').combine(Patient.active)",
  "Patient.multipleBirth.combine(1).combine('1')",
  "Patient.name.given.combine(1.0)",
  "Patient.telecom.value.combine(1e2)",
  "@2020.combine(@2020-01).combine('2020')",
  "'a'.combine(Patient.name.family).combine(Patient.name.given)"
];
const OTHERS = ["'a'", "'b'.combine('1')", '1', '1.0', 'Patient.name.given', "'male'", '100', '{}'];
const FUNCTIONS = ['isDistinct()', 'distinct()'];
const WITH_OTHER = ['union', 'intersect', 'exclude', 'subsetOf', 'supersetOf'];

const show = (list) => list.map(e => `${e.fhirType()}:${e.primitiveValue()}`);

async function both(expression) {
  const keyed = new FHIRPathEngine(structures);
  const pairwise = new FHIRPathEngine(structures);
  pairwise.equalityKeys = () => null;
  const run = async (engine) => {
    try {
      return show(await engine.evaluate(engine.newFrame(), root, expression));
    } catch (e) {
      return `error: ${e.message}`;
    }
  };
  return [await run(keyed), await run(pairwise)];
}

describe('FHIRPath: equality keys give the same answers as comparing pairs', () => {
  const cases = [];
  for (const c of COLLECTIONS) {
    for (const f of FUNCTIONS) {
      cases.push(`(${c}).${f}`);
    }
    for (const f of WITH_OTHER) {
      for (const o of OTHERS) {
        cases.push(`(${c}).${f}(${o})`, `(${o}).${f}(${c})`);
      }
    }
    for (const o of OTHERS) {
      cases.push(`(${c}) | (${o})`);
    }
  }
  test.each(cases)('%s', async (expression) => {
    const [keyed, pairwise] = await both(expression);
    expect(keyed).toEqual(pairwise);
  });

  test('the keys are used: a large collection is quick', async () => {
    const given = Array.from({ length: 20000 }, (_, i) => String(i % 10000));
    const big = Element.fromResource({ resourceType: 'Patient', name: [{ given }] }, structures);
    const engine = new FHIRPathEngine(structures);
    const started = Date.now();
    const result = await engine.evaluate(engine.newFrame(), big, 'Patient.name.given.distinct().count() | Patient.name.given.isDistinct() | ' +
      "(Patient.name.given | Patient.name.given).count() | Patient.name.given.intersect(Patient.name.given).count() | " +
      "Patient.name.given.exclude('1').count()");
    expect(result.map(e => e.value)).toEqual([10000, false, 19998]);
    expect(Date.now() - started).toBeLessThan(3000);
  }, 60000);
});
