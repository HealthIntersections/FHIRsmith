const { parseResource, readCodeSystem, extractVersion, closure } = require('../../mappings/cs-content');
const { releaseOrder, likeEscape } = require('../../mappings/cs-store');
const pages = require('../../mappings/pages');

function sample(overrides = {}) {
  return {
    resourceType: 'CodeSystem',
    url: 'http://example.org/cs',
    version: '1.0.0',
    name: 'Sample',
    status: 'active',
    content: 'complete',
    versionAlgorithmString: 'semver',
    property: [
      { code: 'status', uri: 'http://hl7.org/fhir/concept-properties#status', type: 'code' },
      { code: 'notSelectable', uri: 'http://hl7.org/fhir/concept-properties#notSelectable', type: 'boolean' },
      { code: 'parent', uri: 'http://hl7.org/fhir/concept-properties#parent', type: 'code' },
      { code: 'colour', type: 'string' }
    ],
    concept: [
      { code: 'A', display: 'Alpha', definition: 'The first',
        property: [{ code: 'notSelectable', valueBoolean: true }],
        concept: [
          { code: 'A1', display: 'Alpha one',
            designation: [{ language: 'fr', value: 'Alpha un' }],
            property: [{ code: 'colour', valueString: 'red' }] }
        ] },
      { code: 'B', display: 'Bravo', property: [{ code: 'status', valueCode: 'retired' }] },
      // a second parent, by property
      { code: 'C', display: 'Charlie', property: [{ code: 'parent', valueCode: 'A1' }, { code: 'parent', valueCode: 'B' }] }
    ],
    ...overrides
  };
}

describe('mappings: reading a CodeSystem', () => {
  test('a version as rows: concepts, status, designations, properties and the hierarchy as edges', async () => {
    const cs = await readCodeSystem(sample(), 'R4');
    const v = extractVersion(cs);
    expect(v.header).toMatchObject({ url: 'http://example.org/cs', version: '1.0.0', versionAlgorithm: 'semver', isA: true });
    expect(JSON.parse(v.header.resource).concept).toBeUndefined();
    expect(v.properties.map(p => p.code)).toEqual(['status', 'notSelectable', 'colour']);
    const byCode = new Map(v.concepts.map(c => [c.code, c]));
    expect([...byCode.keys()].sort()).toEqual(['A', 'A1', 'B', 'C']);
    expect(byCode.get('A')).toMatchObject({ notSelectable: true, inactive: false, definition: 'The first' });
    expect(byCode.get('B')).toMatchObject({ inactive: true, status: 'retired' });
    expect(byCode.get('A1').designations).toEqual([{ language: 'fr', useSystem: null, useCode: null, useDisplay: null, value: 'Alpha un' }]);
    expect(byCode.get('A1').properties).toEqual([{ code: 'colour', type: 'string', value: 'red', system: null, display: null }]);
    // parent properties are the hierarchy, not properties
    expect(byCode.get('C').properties).toEqual([]);
    expect(v.edges.map(e => e.join('<')).sort()).toEqual(['A1<A', 'C<A1', 'C<B']);
  });

  test('a hierarchy that does not mean is-a has no closure', async () => {
    const v = extractVersion(await readCodeSystem(sample({ hierarchyMeaning: 'part-of' }), 'R4'));
    expect(v.header.isA).toBe(false);
    expect(v.edges.length).toBe(3);
  });

  test('only complete code systems with a version are loaded', async () => {
    await expect(readCodeSystem(sample({ content: 'fragment' }), 'R4')).rejects.toThrow(/only complete code systems/);
    await expect(readCodeSystem(sample({ version: undefined }), 'R4')).rejects.toThrow(/has no version/);
    await expect(readCodeSystem(sample({ content: 'supplement', supplements: 'http://example.org/other' }), 'R4')).rejects.toThrow(/supplement/);
    await expect(readCodeSystem(sample(), 'R6')).rejects.toThrow(/Unknown FHIR version/);
  });

  test('JSON and XML uploads', () => {
    expect(parseResource(Buffer.from('﻿' + JSON.stringify(sample()))).url).toBe('http://example.org/cs');
    const xml = '<CodeSystem xmlns="http://hl7.org/fhir"><url value="http://example.org/x"/><version value="2"/>' +
      '<status value="active"/><content value="complete"/><concept><code value="X"/><display value="Ex"/></concept></CodeSystem>';
    const json = parseResource(xml);
    expect(json.resourceType).toBe('CodeSystem');
    expect(json.url).toBe('http://example.org/x');
    expect(json.concept[0].code).toBe('X');
    expect(() => parseResource('{"resourceType": "ValueSet"}')).toThrow(/not a CodeSystem/);
    expect(() => parseResource('not json')).toThrow(/neither JSON nor XML/);
  });
});

describe('mappings: closure', () => {
  test('every ancestor of every concept, polyhierarchy included', () => {
    const pairs = closure([['A1', 'A'], ['C', 'A1'], ['C', 'B']]).map(p => p.join('>')).sort();
    expect(pairs).toEqual(['A1>C', 'A>A1', 'A>C', 'B>C']);
  });

  test('a cycle does not loop, and no concept is its own ancestor', () => {
    const pairs = closure([['x', 'y'], ['y', 'z'], ['z', 'x']]).map(p => p.join('>')).sort();
    expect(pairs).toEqual(['x>y', 'x>z', 'y>x', 'y>z', 'z>x', 'z>y']);
  });
});

describe('mappings: version order and search text', () => {
  test('by version algorithm when every version has one, else as loaded', () => {
    const v = (id, version, alg = 'semver') => ({ version_id: id, version, version_algorithm: alg });
    expect(releaseOrder([v(1, '1.10.0'), v(2, '1.2.0'), v(3, '1.9.1')]).map(x => x.version)).toEqual(['1.2.0', '1.9.1', '1.10.0']);
    expect(releaseOrder([v(1, '1.10.0'), v(2, '1.2.0', null)]).map(x => x.version)).toEqual(['1.10.0', '1.2.0']);
  });

  test('LIKE wildcards are taken literally', () => {
    expect(likeEscape('50%_a\\b')).toBe('50\\%\\_a\\\\b');
  });
});

describe('mappings: pages escape what they show', () => {
  test('search results and details', () => {
    const html = pages.resultsFragment(1, [{ code_id: 1, code: '<x>', display: '"&', in_current: 0 }], { q: '<q>', version: '', all: false });
    expect(html).toContain('&lt;x&gt;');
    expect(html).not.toContain('<x>');
    expect(html).toContain('not current');
    const detail = pages.detailFragment({
      line: { line_id: 1, current_version_id: 2 },
      code: { code: '<c>', display: 'old' },
      versions: [{ version_id: 1, version: '1', present: 1, display: 'one' }, { version_id: 2, version: '2', present: 1, display: '<b>two</b>' }],
      version: { version_id: 2, version: '2' },
      facts: { display: '<b>two</b>', inactive: 1 },
      designations: [], properties: [], parents: [], children: [], childCount: 0
    }, { version: '' });
    expect(detail).toContain('&lt;b&gt;two&lt;/b&gt;');
    expect(detail).not.toContain('<b>two</b>');
    expect(detail).toContain('inactive');
    // the display changed between the versions
    expect(detail).toContain('mappings-changed');
  });
});
