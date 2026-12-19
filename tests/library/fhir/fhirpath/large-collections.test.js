//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// Collections bigger than push(...list) can take (about 120,000 items: RangeError, the call stack)
// are made without it: a group, a function's result, descendants(), select(), $total

const { testStructures } = require('../../../helpers/fhir-structures');
const { FHIRPathEngine } = require('../../../../library/fhir/fhirpath/fhirpath-engine');
const { Element } = require('../../../../library/fhir/element-model');
const { addAll } = require('../../../../library/utils/utilities');

const N = 200000;
let structures;
let root;

beforeAll(async () => {
  structures = await testStructures('r4');
  const patient = { resourceType: 'Patient', identifier: [] };
  for (let i = 0; i < N; i++) {
    patient.identifier.push({ value: String(i) });
  }
  root = Element.fromResource(patient, structures);
}, 120000);

describe('FHIRPath: large collections', () => {
  test('addAll takes more than push(...) can', () => {
    const big = new Array(N).fill(1);
    expect(() => [].push(...big)).toThrow(RangeError);
    expect(addAll([0], big).length).toBe(N + 1);
    expect(addAll([], null)).toEqual([]);
  });

  test.each([
    ['(Patient.identifier).count()', N],
    ['Patient.identifier.select(value).count()', N],
    ['Patient.identifier.descendants().count()', N],
    ['Patient.identifier.value.aggregate($total + 1, 0)', N]
  ])('%s', async (expression, expected) => {
    const engine = new FHIRPathEngine(structures);
    const result = await engine.evaluate(engine.newFrame(), root, expression);
    expect(result.map(e => e.value)).toEqual([expected]);
  }, 60000);
});
