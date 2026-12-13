// The mappings module's ConceptMap reading: R3/R4/R5 to the rows of a map, with R5 relationships
// only (an R4 equivalence becomes a relationship, and is not kept)

const { parseMapResource, resourceTypeOf, readConceptMap, extractMap, splitCanonical } = require('../../mappings/cm-content');
const pages = require('../../mappings/pages');

const R4 = {
  resourceType: 'ConceptMap', url: 'http://example.org/cm', version: '1', status: 'active', name: 'Test',
  source: 'http://example.org/vs1', target: 'http://example.org/vs2',
  group: [{
    source: 'http://example.org/cs', sourceVersion: '2.0.0', target: 'http://loinc.org',
    element: [
      { code: 'A', display: 'Alpha', target: [{ code: '1-8', equivalence: 'equal' }, { code: '2-6', equivalence: 'wider', comment: 'roughly' }] },
      { code: 'B', target: [{ equivalence: 'unmatched', comment: 'nothing fits' }] },
      { code: 'A', target: [{ code: '3-4', equivalence: 'inexact', dependsOn: [{ property: 'http://example.org/p', system: 'http://s', value: 'v' }] }] }
    ],
    unmapped: { mode: 'provided' }
  }]
};

function copy(x) {
  return JSON.parse(JSON.stringify(x));
}

describe('mappings: reading a ConceptMap', () => {
  test('R4: relationships only, group versions, noMap, and a repeated source code is one element', () => {
    const cm = readConceptMap(copy(R4), 'R4');
    const targets = cm.group[0].element.flatMap(e => e.target || []);
    expect(targets.every(t => t.equivalence === undefined && !t.modifierExtension)).toBe(true);
    const m = extractMap(cm);
    expect(m.header).toMatchObject({ url: 'http://example.org/cm', version: '1', sourceScope: 'http://example.org/vs1', targetScope: 'http://example.org/vs2' });
    expect(JSON.parse(m.header.resource).group).toBeUndefined();
    const g = m.groups[0];
    expect(g.source).toEqual({ uri: 'http://example.org/cs', version: '2.0.0' });
    expect(g.target).toEqual({ uri: 'http://loinc.org', version: null });
    expect(g.unmapped.mode).toBe('use-source-code');
    expect(g.elements.map(e => e.code)).toEqual(['A', 'B']);
    const a = g.elements[0];
    expect(a.targets.map(t => [t.code, t.relationship])).toEqual([
      ['1-8', 'equivalent'], ['2-6', 'source-is-narrower-than-target'], ['3-4', 'related-to']]);
    expect(a.targets[2].attrs).toEqual([{ kind: 'dependsOn', seq: 0, attribute: 'http://example.org/p', valueType: 'Coding', value: 'v',
      system: 'http://s', display: null, valueSet: null }]);
    expect(g.elements[1]).toMatchObject({ noMap: true, comment: 'nothing fits', targets: [] });
    expect(m.counts).toEqual({ groups: 1, elements: 2, targets: 3, noMap: 1, merged: 1 });
  });

  test('R5: canonical versions, properties and attributes, and relationships that are not R5 are refused', () => {
    const r5 = {
      resourceType: 'ConceptMap', url: 'http://example.org/cm5', status: 'draft',
      property: [{ code: 'score', type: 'decimal' }], additionalAttribute: [{ code: 'age', type: 'Quantity' }],
      group: [{
        source: 'http://snomed.info/sct|http://snomed.info/sct/900000000000207008/version/20250201', target: 'http://loinc.org|2.80',
        element: [{ code: '1', target: [{ code: 'x', relationship: 'equivalent', property: [{ code: 'score', valueDecimal: 0.9 }],
          product: [{ attribute: 'age', valueQuantity: { value: 3, unit: 'a' } }] }] }]
      }]
    };
    const m = extractMap(readConceptMap(copy(r5), 'R5'));
    expect(m.header.version).toBe('');
    expect(m.attributes.map(a => [a.kind, a.code])).toEqual([['property', 'score'], ['attribute', 'age']]);
    expect(m.groups[0].source).toEqual({ uri: 'http://snomed.info/sct', version: 'http://snomed.info/sct/900000000000207008/version/20250201' });
    expect(m.groups[0].elements[0].targets[0].attrs.map(a => [a.kind, a.attribute, a.valueType, a.value])).toEqual([
      ['property', 'score', 'decimal', '0.9'], ['product', 'age', 'Quantity', '3']]);

    const bad = copy(r5);
    bad.group[0].element[0].target[0].relationship = 'equal';
    expect(() => readConceptMap(bad, 'R5')).toThrow(/'equal' is not an R5 relationship/);
    const none = copy(r5);
    delete none.group[0].source;
    expect(() => readConceptMap(none, 'R5')).toThrow(/group 1 has no source system/);
    expect(() => readConceptMap({ resourceType: 'ConceptMap', status: 'draft' }, 'R5')).toThrow(/no url/);
  });

  test('targets and noMap together: the targets win', () => {
    const r5 = { resourceType: 'ConceptMap', url: 'http://x', status: 'draft', group: [{ source: 'http://a', target: 'http://b',
      element: [{ code: '1', noMap: true }, { code: '1', target: [{ code: '2', relationship: 'related-to' }] }] }] };
    const e = extractMap(readConceptMap(r5, 'R5')).groups[0].elements;
    expect(e).toHaveLength(1);
    expect(e[0]).toMatchObject({ noMap: false, targets: [{ code: '2' }] });
  });

  test('what an upload is, JSON or XML', () => {
    expect(resourceTypeOf(Buffer.from('﻿  {"resourceType" : "ConceptMap", "url": "x"}'))).toBe('ConceptMap');
    expect(resourceTypeOf('<?xml version="1.0"?>\n<!-- a <comment> -->\n<CodeSystem xmlns="http://hl7.org/fhir"/>')).toBe('CodeSystem');
    expect(resourceTypeOf('<f:ConceptMap xmlns:f="http://hl7.org/fhir"/>')).toBe('ConceptMap');
    expect(resourceTypeOf('{"url": "x"}')).toBeNull();
    expect(() => parseMapResource('{"resourceType": "CodeSystem"}')).toThrow(/not a ConceptMap/);
    const xml = '<ConceptMap xmlns="http://hl7.org/fhir"><url value="http://example.org/x"/><status value="draft"/>' +
      '<group><source value="http://a"/><target value="http://b"/><element><code value="1"/>' +
      '<target><code value="2"/><relationship value="equivalent"/></target></element></group></ConceptMap>';
    const m = extractMap(readConceptMap(parseMapResource(xml), 'R5'));
    expect(m.groups[0].elements[0].targets[0]).toMatchObject({ code: '2', relationship: 'equivalent' });
    expect(splitCanonical('http://a|1|2')).toEqual({ uri: 'http://a', version: '1|2' });
  });
});

describe('mappings: a code\'s maps, as cards', () => {
  test('from and to the code, the whole element, the version range', () => {
    const scope = (side, line, from) => [{ group_id: 7, side, line_id: line, from_version_id: from, to_version_id: null }];
    const card = (extra) => ({ element_id: 1, group_id: 7, map_id: 2, group_seq: 0, code: 'A', display: 'a', value_set: null, no_map: 0, comment: null,
      map_url: 'http://m', map_version: '', map_title: 'The <map>', map_status: 'draft', source_uri: 'http://s', target_uri: 'http://t',
      line: { line_id: 1, display: 'Apple' }, scope: { source: scope('source', 1, 11), target: scope('target', 5, null) },
      targets: [{ seq: 0, code: 'X', display: null, relationship: 'source-is-broader-than-target', attrs: [], line: { line_id: 5, display: 'Ex' } },
        { seq: 1, code: 'Q', display: 'q', relationship: 'related-to', attrs: [], line: null }], ...extra });
    const d = {
      line: { line_id: 1, current_version_id: 12 }, code: { code: 'A', display: 'Apple' },
      versions: [{ version_id: 10, version: '1', present: 1 }, { version_id: 11, version: '2', present: 1 }, { version_id: 12, version: '3', present: 1 }],
      version: { version_id: 12, version: '3' }, facts: { display: 'Apple' }, designations: [], properties: [], parents: [], children: [], childCount: 0,
      mappings: { asSource: { total: 3, elements: [card()] }, asTarget: { total: 0, elements: [] },
        ancestors: [{ code: 'P<', display: 'Parent', asSource: 2, asTarget: 0 }, { code: 'R', display: null, asSource: 1, asTarget: 3 }] }
    };
    const html = pages.detailFragment(d, { version: '' });
    expect(html).toContain('Maps from this code <span class="mappings-count">3</span>');
    expect(html).toContain('The first 1 of 3.');
    expect(html).toContain('No map has this code as a target.');
    expect(html).toContain('The &lt;map&gt;');
    expect(html).not.toContain('<map>');
    // this code, highlighted (a link in place); a target in another code system; one not found
    expect(html).toContain('<span class="mappings-this"><a class="cs-code-link" data-code="A"');
    expect(html).toContain('<a href="/mappings/cs/5?code=X"><code>X</code></a> Ex');
    expect(html).toContain('<code>Q</code> q</span> <span class="label label-danger"');
    expect(html).toContain('broader than');
    expect(html).not.toContain('mappings-card-out');
    // the ancestors with maps: links only
    expect(html).toContain('Ancestors with maps <span class="mappings-count">2</span>');
    expect(html).toContain('<a class="cs-code-link" data-code="P&lt;" href="/mappings/cs/1?code=P%3C"><code>P&lt;</code></a> Parent <span class="mappings-hint">(2 from)</span>');
    expect(html).toContain('(1 from, 3 to)');
    // version 1 is before the group's range (from 2)
    const old = pages.detailFragment({ ...d, version: { version_id: 10, version: '1' } }, { version: '10' });
    expect(old).toContain('mappings-card mappings-card-out');
    expect(old).toContain('not for 1');
  });
});

describe('mappings: map pages escape what they show', () => {
  test('the map page', () => {
    const scope = [{ line_id: 3, uri: 'http://a', edition: '', line_title: 'A<', from_version: '1', to_version: null }];
    const group = { group_id: 7, seq: 0, source_uri: 'http://a', source_version: '1', target_uri: 'http://b', target_version: null,
      element_count: 2, scope: { source: scope, target: [] } };
    const html = pages.mapPage({ map_id: 1, url: 'http://m', version: '', status: 'draft', description: '<d>' }, [group], {
      group, q: '', csrf: 't', canDelete: true, owners: [{ userName: 'Pat<' }],
      elements: { total: 2, offset: 0, limit: 100, rows: [
        { element_id: 1, group_id: 7, code: 'C<', display: 'map display', line: { line_id: 3, display: 'line display' }, no_map: 0, scope: group.scope,
          targets: [{ code: 'T', display: 't', line: null, relationship: 'source-is-broader-than-target', attrs: [], value_set: null }] },
        { element_id: 2, group_id: 7, code: 'Z', display: null, line: null, no_map: 1, scope: group.scope, targets: [] }] }
    });
    expect(html).not.toMatch(/<d>|C<|Pat<|A</);
    expect(html).toContain('href="/mappings/cs/3?code=C%3C"');
    expect(html).toContain('(map: map display)');
    expect(html).toContain('broader than');
    expect(html).toContain('1 onwards');
    expect(html).toContain('not held here');
    // Z: not in the scoped line
    expect(html).toContain('<code>Z</code> </span> <span class="label label-danger"');
    expect(html).toContain('no map');
    // the same cards as a code's maps, without the map's name (it's this map), nothing highlighted
    expect(html).toContain('<div class="mappings-map-cards"><div class="mappings-card"><table class="mappings-card-element">');
    expect(html).not.toContain('mappings-card-head');
    expect(html).not.toContain('mappings-this');
    expect(html).toContain('Delete this map');
  });
});
