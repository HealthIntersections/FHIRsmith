//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// The rules for =, != , ~ and !~ on Time values are tested in fhir-test-cases (testTimeEquality)

const { testStructures } = require('../../../helpers/fhir-structures');
const { FHIRPathEngine } = require('../../../../library/fhir/fhirpath/fhirpath-engine');
const { Element } = require('../../../../library/fhir/element-model');

let structures;

beforeAll(async () => {
  structures = await testStructures('r4');
}, 120000);

describe('FHIRPath: equality keys of times', () => {
  test('times with seconds have keys, so a large collection is not compared pair by pair', () => {
    const engine = new FHIRPathEngine(structures);
    const time = (value) => Element.fromResource({
      resourceType: 'Observation', status: 'final', code: { text: 'x' }, valueTime: value
    }, structures).getChildrenByName('value', true)[0];
    expect(engine.equalityKeys(['10:30:00', '10:30:00.0', '10:30:05.50'].map(time)))
      .toEqual(['10:30:0', '10:30:0', '10:30:5.5']);
    expect(engine.equalityKeys(['10:30:00', '10:30'].map(time))).toBeNull();
  });
});
