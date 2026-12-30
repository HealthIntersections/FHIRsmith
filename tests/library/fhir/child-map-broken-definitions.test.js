//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// getChildMap (library/fhir/element-model.js, and the snapshot generator's ProfileUtilities) on
// structure definitions that are broken: it says so, rather than overflowing the stack or failing
// on a path that isn't there. The same cases as core's ProfileUtilitiesChildMapTests and
// StructureChildrenChildMapTests.

const { getChildMap } = require('../../../library/fhir/element-model');
const { ProfileUtilities } = require('../../../library/fhir/snapshot');

const element = (path, contentReference) => {
  const ed = {};
  if (path) {
    ed.id = path;
    ed.path = path;
  }
  if (contentReference) {
    ed.contentReference = contentReference;
  }
  return ed;
};

const structure = (...elements) => ({
  resourceType: 'StructureDefinition',
  url: 'http://example.org/StructureDefinition/X',
  snapshot: { element: elements }
});

// each way of asking for the children of an element: the list of ElementDefinitions
const WAYS = [
  ['element-model getChildMap', (sd, ed) => getChildMap(null, sd, ed)],
  ['ProfileUtilities.getChildMap', (sd, ed) => new ProfileUtilities(null, [], null).getChildMap(sd, ed, false).getList()]
];

describe.each(WAYS)('%s on a broken structure definition', (name, childrenOf) => {
  test('a contentReference to the element itself is an error', () => {
    const a = element('X.a', '#X.a');
    const sd = structure(element('X'), a);
    expect(() => childrenOf(sd, a)).toThrow(/contentReference '#X.a' on element 'X.a'/);
  });

  test('contentReferences that refer to each other are an error', () => {
    const a = element('X.a', '#X.b');
    const b = element('X.b', '#X.a');
    const sd = structure(element('X'), a, b);
    expect(() => childrenOf(sd, a)).toThrow(/contentReference '#X.[ab]' on element 'X.[ab]' leads back/);
  });

  test('contentReferences that go round three elements are an error', () => {
    const a = element('X.a', '#X.b');
    const b = element('X.b', '#X.c');
    const c = element('X.c', '#X.a');
    const sd = structure(element('X'), a, b, c);
    expect(() => childrenOf(sd, b)).toThrow(/leads back/);
  });

  test('a contentReference to an element with children gives its children', () => {
    const a = element('X.a', '#X.b');
    const sd = structure(element('X'), a, element('X.b'), element('X.b.c'), element('X.b.d'));
    expect(childrenOf(sd, a).map(e => e.path)).toEqual(['X.b.c', 'X.b.d']);
  });

  test('an element with no path has no children', () => {
    const noPath = element(null);
    const sd = structure(element('X'), noPath, element('X.b'));
    expect(childrenOf(sd, noPath)).toEqual([]);
  });

  test('an element followed by one with no path has no children', () => {
    const a = element('X.a');
    const sd = structure(element('X'), a, element(null));
    expect(childrenOf(sd, a)).toEqual([]);
  });
});
