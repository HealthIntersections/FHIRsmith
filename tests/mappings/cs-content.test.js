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
  test('by version when every version has an algorithm, or all look the same kind of version, else as loaded', () => {
    const v = (id, version, alg = 'semver') => ({ version_id: id, version, version_algorithm: alg });
    expect(releaseOrder([v(1, '1.10.0'), v(2, '1.2.0'), v(3, '1.9.1')]).map(x => x.version)).toEqual(['1.2.0', '1.9.1', '1.10.0']);
    // no algorithm, but all semver: newer loaded first, then older
    expect(releaseOrder([v(1, '1.10.0', null), v(2, '1.2.0', null)]).map(x => x.version)).toEqual(['1.2.0', '1.10.0']);
    // all dates
    expect(releaseOrder([v(1, '2025-09-01', null), v(2, '2024-03-01', null)]).map(x => x.version)).toEqual(['2024-03-01', '2025-09-01']);
    // different kinds, or not recognisable: as loaded
    expect(releaseOrder([v(1, '1.10.0', null), v(2, '2024-03-01', null)]).map(x => x.version)).toEqual(['1.10.0', '2024-03-01']);
    expect(releaseOrder([v(1, 'beta', null), v(2, 'alpha', null)]).map(x => x.version)).toEqual(['beta', 'alpha']);
  });

  test('LIKE wildcards are taken literally', () => {
    expect(likeEscape('50%_a\\b')).toBe('50\\%\\_a\\\\b');
  });
});

describe('mappings: how long a task took', () => {
  test('finished, running, not started', () => {
    const at = (s) => new Date(Date.UTC(2026, 0, 1) + s * 1000);
    expect(pages.took({ started: at(0), finished: at(0.15) })).toBe('0.15 s');
    expect(pages.took({ started: at(0), finished: at(2.5) })).toBe('2.5 s');
    expect(pages.took({ started: at(0), finished: at(42) })).toBe('42 s');
    expect(pages.took({ started: at(0), finished: at(200) })).toBe('3 min 20 s');
    expect(pages.took({ started: at(0), finished: at(3900) })).toBe('1 h 5 min');
    expect(pages.took({ started: at(0), finished: null }, at(5).getTime())).toBe('5.0 s so far');
    expect(pages.took({ started: null, finished: null })).toBe('');
  });
});

describe('mappings: pages escape what they show', () => {
  test('search results and details', () => {
    const html = pages.resultsFragment(1, [{ code_id: 1, code: '<x>', display: '"&', in_current: 0 }], { q: '<q>', version: '', all: false });
    expect(html).toContain('&lt;x&gt;');
    expect(html).not.toContain('<x>');
    expect(html).toContain('not current');
    expect(html).not.toContain('The first');
    // at the limit: say so
    const rows = [1, 2].map(n => ({ code_id: n, code: 'C' + n, display: '', in_current: 1 }));
    expect(pages.resultsFragment(1, rows, { q: '', version: '', all: false }, 2)).toContain('The first 2 codes');
    expect(pages.resultsFragment(1, rows, { q: 'C', version: '', all: false }, 2)).toContain('The first 2 matches');
    // how many mappings each code has (none: nothing)
    const counted = pages.resultsFragment(1, rows, { q: '', version: '', all: false, mappingCounts: new Map([['C1', { asSource: 2, asTarget: 1 }]]) }, 10);
    expect(counted).toContain('<code>C1</code> </a><span class="mappings-code-count" title="3 mappings: 2 from this code, 1 to it">3</span></li>');
    expect(counted.match(/mappings-code-count/g).length).toBe(1);
    expect(pages.resultsFragment(1, rows, { q: '', version: '', all: false, mappingCounts: new Map([['C2', { asSource: 0, asTarget: 1 }]]) }, 10))
      .toContain('title="1 mapping: 1 to it">1</span>');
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
    const tabs = (html) => [...html.matchAll(/data-tab="([a-z]+)"/g)].map(m => m[1]);
    expect(tabs(detail)).toEqual(['definition', 'relationships', 'properties', 'designations', 'history']);
    // not in the version shown: only the history
    const missing = pages.detailFragment({
      line: { line_id: 1, current_version_id: 2 },
      code: { code: 'c', display: 'old' },
      versions: [{ version_id: 1, version: '1', present: 1, display: 'one' }, { version_id: 2, version: '2', present: null }],
      version: { version_id: 2, version: '2' },
      facts: null, designations: [], properties: [], parents: null, children: null, childCount: 0
    }, { version: '' });
    expect(tabs(missing)).toEqual(['history']);
    expect(missing).toContain('not in version 2');

    // a version with an is-a hierarchy: search within the code's descendants or ancestors
    expect(detail).not.toContain('cs-focus-link');
    const isA = pages.detailFragment({
      line: { line_id: 1, current_version_id: 2 },
      code: { code: 'c&', display: 'old' },
      versions: [{ version_id: 2, version: '2', present: 1, display: 'two', is_a: 1 }],
      version: { version_id: 2, version: '2', is_a: 1 },
      facts: { display: 'two' }, designations: [], properties: [], parents: [], children: [], childCount: 0,
      descendantCount: 1234, ancestorCount: 0
    }, { version: '' });
    // buttons with their counts: none, disabled (not a link)
    expect(isA).toContain('data-focus="c&amp;" data-axis="descendants" href="/mappings/cs/1?focus=c%26&amp;code=c%26"');
    expect(isA).toContain('Descendants <span class="badge">1,234</span>');
    expect(isA).not.toContain('data-axis="ancestors"');
    expect(isA).toContain('<span class="btn btn-default btn-xs disabled" aria-disabled="true" title="This code has no ancestors">Ancestors <span class="badge">0</span></span>');
    // the tabs are in a box
    expect(isA).toContain('<div class="mappings-code-box"><div class="mappings-tabs"');
  });

  test('search results within a focus', () => {
    const focusInfo = { code: '<f>', display: 'Eff', axis: 'descendants', versionId: 2, version: '2', isA: true, present: true, count: 1234 };
    const rows = [{ code_id: 1, code: 'C1', display: 'one', in_current: 1 }];
    const html = pages.resultsFragment(1, rows, { q: '', version: '', all: false, code: 'C1', focus: '<f>', axis: 'descendants', focusInfo });
    expect(html).toContain('Descendants of');
    expect(html).toContain('&lt;f&gt;');
    expect(html).not.toContain('<f>');
    expect(html).toContain('(1,234)');
    // the results keep the focus; the bar switches to the ancestors, or clears it
    expect(html).toContain('href="/mappings/cs/1?focus=%3Cf%3E&amp;code=C1"');
    expect(html).toContain('data-axis="ancestors"');
    expect(html).toContain('data-focus="" data-axis=""');
    const none = pages.resultsFragment(1, [], { q: '', version: '', focus: 'f', axis: 'ancestors', focusInfo: { ...focusInfo, axis: 'ancestors', isA: false } });
    expect(none).toContain('Ancestors of');
    expect(none).toContain('has no is-a hierarchy');
    expect(pages.resultsFragment(1, [], { q: '', version: '', focus: 'f', focusInfo: { ...focusInfo, present: false } })).toContain('not in version 2');
  });
});
