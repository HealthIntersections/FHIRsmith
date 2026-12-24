//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// =, != , ~ and !~ on Time values follow the precision rules of FHIRPath 6.1: seconds and
// milliseconds are one precision, and a time to the minute can't be said to equal one to the second

const { testStructures } = require('../../../helpers/fhir-structures');
const { FHIRPathEngine } = require('../../../../library/fhir/fhirpath/fhirpath-engine');
const { Element } = require('../../../../library/fhir/element-model');

let structures;
let root;

beforeAll(async () => {
  structures = await testStructures('r4');
  root = Element.fromResource({
    resourceType: 'Observation', status: 'final', code: { text: 'x' }, valueTime: '10:30:00',
    component: [{ code: { text: 'y' }, valueTime: '10:30:00.000' }]
  }, structures);
}, 120000);

describe('FHIRPath: equality and equivalence of times', () => {
  test.each([
    ['@T10:30:00 = @T10:30:00.0', [true]],
    ['@T10:30:00 != @T10:30:00.0', [false]],
    ['@T10:30:00.5 = @T10:30:00.50', [true]],
    ['@T10:30:00.5 = @T10:30:00.6', [false]],
    ['@T10:30:59.000001 = @T10:30:59', [false]],
    ['@T10:30:59.000001 != @T10:30:59', [true]],
    ['@T10:30:59.000001 ~ @T10:30:59', [false]],
    ['(@T10:30:59.000001 | @T10:30:59).count()', [2]],
    ['@T10:30 = @T10:30', [true]],
    ['@T10:30 = @T10:31:00', [false]],
    ['@T10:30 != @T10:31:00', [true]],
    ['@T10:30 = @T10:30:00', []],
    ['@T10:30 != @T10:30:00', []],
    ['@T12:00 ~ @T12:00', [true]],
    ['@T12:00 !~ @T12:01', [true]],
    ['@T10:30:00 ~ @T10:30:00.0', [true]],
    ['@T10:30 ~ @T10:30:00', [false]],
    ['@T10:30 !~ @T10:30:00', [true]],
    ['@T10:30 ~ @2015-02-04', [false]],
    ['@T10:30:00 in (@T10:30:00.0 | @T11:00)', [true]],
    ['(@T10:30:00 | @T10:30:00.0).count()', [1]],
    ['@T10:30:00.combine(@T10:30:00.0).isDistinct()', [false]],
    ['@T10:30:00.combine(@T10:30:00.0).distinct().count()', [1]],
    ['@T10:00:00.combine(@T11:00:00).isDistinct()', [true]],
    ['@T10:30.combine(@T10:30:00).distinct().count()', [0]],
    ['@T10:30.combine(@T10:30:00).isDistinct()', []],
    ['@T10:30.combine(@T10:30).distinct().count()', [1]],
    ["@T10:30:00.combine('10:30:00').distinct().count()", [1]],
    ['Observation.value = Observation.component.value', [true]],
    ['Observation.value ~ Observation.component.value', [true]],
    ['Observation.value = @T10:30', []]
  ])('%s', async (expression, expected) => {
    const engine = new FHIRPathEngine(structures);
    const result = await engine.evaluate(engine.newFrame(), root, expression);
    expect(result.map(e => e.value)).toEqual(expected);
  });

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
