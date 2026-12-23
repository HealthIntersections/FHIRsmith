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
    // the heading: how many, a link to them
    expect(html).toContain('<a class="mappings-code-head-count" href="#mappings-maps"><span class="mappings-code-count" title="3 mappings: 3 from this code">3 mappings</span></a></div>');
    expect(html).toContain('<div class="mappings-maps" id="mappings-maps">');
    const none = pages.detailFragment({ ...d, mappings: { ...d.mappings, asSource: { total: 0, elements: [] } } }, { version: '' });
    expect(none).toContain('<span class="mappings-hint mappings-code-head-count">no mappings</span>');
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

describe('mappings: the maps a terminology file defined, on the pages', () => {
  const by = { defined_by: 12, defined_by_line: 3, defined_by_uri: 'http://loinc.org', defined_by_edition: '', defined_by_title: 'LO<INC', defined_by_version: '2.83' };

  test('a card says what defined it, and offers no change', () => {
    const card = (extra) => ({ element_id: 1, group_id: 7, map_id: 2, group_seq: 0, code: 'A', display: 'a', value_set: null, no_map: 0, comment: null,
      map_url: 'http://loinc.org/cm/sct', map_version: '2.83', map_title: null, map_name: 'LOINC sct Concept Map', map_status: 'active',
      source_uri: 'http://loinc.org', target_uri: 'http://snomed.info/sct', line: { line_id: 3, display: 'a' },
      scope: { source: [{ group_id: 7, side: 'source', line_id: 3, from_version_id: 12, to_version_id: 12 }], target: [] },
      targets: [{ seq: 0, code: 'X', display: null, relationship: 'equivalent', attrs: [], line: null }], ...extra });
    const d = {
      line: { line_id: 3, current_version_id: 12 }, code: { code: 'A', display: 'a' }, versions: [{ version_id: 12, version: '2.83', present: 1 }],
      version: { version_id: 12, version: '2.83' }, facts: { display: 'a' }, designations: [], properties: [], parents: [], children: [], childCount: 0,
      mappings: { asSource: { total: 2, elements: [card(by), card({ element_id: 2, map_id: 4 })] }, asTarget: { total: 0, elements: [] }, ancestors: [] }
    };
    const html = pages.detailFragment(d, { version: '', canPropose: true });
    expect(html).toContain('<span class="mappings-card-defined-by">defined by <a href="/mappings/cs/3?version=12">LO&lt;INC</a> <span class="mappings-hint">2.83</span></span>');
    // a change can be proposed to the uploaded map's element, not the file's
    expect(html).not.toContain('data-element="1"');
    expect(html).toContain('data-element="2"');
  });

  test('the map page, the list of maps, and the load task\'s result', () => {
    const map = { map_id: 5, url: 'http://loinc.org/cm/sct', version: '2.83', status: 'active', defined_by: 12 };
    const html = pages.mapPage(map, [], { group: null, elements: null, q: '', owners: [], canDelete: false, csrf: 'c', canPropose: false, readOnly: true,
      definedBy: { version_id: 12, version: '2.83', line_id: 3, uri: 'http://loinc.org', edition: '', line_title: 'LOINC' } });
    expect(html).toContain('<span class="label label-default">read-only</span> Defined by <a href="/mappings/cs/3?version=12">LOINC</a>');
    expect(html).not.toContain('/delete');
    // one the user can't see the code system of: not named
    expect(pages.mapPage(map, [], { group: null, elements: null, q: '', owners: [], readOnly: true, definedBy: null }))
      .toContain('Defined by a code system\'s terminology file');

    const list = pages.mapsPage([{ map_id: 5, url: 'http://loinc.org/cm/sct', version: '2.83', name: 'LOINC sct Concept Map', status: 'active',
      group_count: 1, element_count: 3, visibility: 'public', ...by }], { canUpload: false });
    expect(list).toContain('<div class="mappings-hint">defined by <a href="/mappings/cs/3?version=12">LO&lt;INC</a>');

    const result = { lineId: 3, versionId: 12, concepts: 4, edges: 2, closure: 3, current: true, conceptMaps: [
      { url: 'http://loinc.org/cm/sct', version: '2.83', loaded: true, mapId: 5, elements: 6987, notes: ['http://x is not held here: its codes are not checked'] },
      { url: 'http://loinc.org/cm/rxnorm', version: '2.83', loaded: false, reason: 'http://loinc.org/cm/rxnorm|2.83 is already loaded' }] };
    const line = { line_id: 3, uri: 'http://loinc.org', title: 'LOINC', visibility: 'public', current_version_id: 12 };
    const settings = pages.settingsPage(line, [{ version_id: 11, version: '2.82', source: 'loinc-2.82.db', file_map_count: 0, file_maps_defined: 12, concept_count: 1, pin_count: 0 },
      { version_id: 12, version: '2.83', source: 'loinc-2.83.db', file_map_count: 3, file_maps_defined: 12, concept_count: 1, pin_count: 0 },
      { version_id: 13, version: 'x', source: null, concept_count: 1, pin_count: 0 },
      { version_id: 14, version: '2.84', source: 'loinc-2.84.db', file_map_count: 12, file_maps_defined: 12, concept_count: 1, pin_count: 0 },
      { version_id: 15, version: '2.85', source: 'loinc-2.85.db', file_map_count: 0, file_maps_defined: 0, concept_count: 1, pin_count: 0 },
      // its file isn't here: how many it defines isn't known
      { version_id: 16, version: '2.86', source: 'loinc-2.86.db', file_map_count: 0, concept_count: 1, pin_count: 0 }], { csrf: 'c' });
    expect(settings).toContain('action="/mappings/cs/3/versions/11/file-maps"');
    expect(settings).toContain('Load the file\'s 12 concept maps</button>');
    expect(settings).toContain('3 of 12 loaded <form method="post" action="/mappings/cs/3/versions/12/file-maps"');
    expect(settings).toContain('Load the missing ones</button>');
    // an uploaded version has no file; all loaded, or the file defines none: nothing to load
    expect(settings).not.toContain('/versions/13/file-maps');
    expect(settings).toContain('<td>12 of 12 loaded</td>');
    expect(settings).not.toContain('/versions/14/file-maps');
    expect(settings).toContain('<span class="mappings-hint">The file defines none</span>');
    expect(settings).not.toContain('/versions/15/file-maps');
    expect(settings).toContain('action="/mappings/cs/3/versions/16/file-maps"');
    expect(settings).toContain('Load the file\'s concept maps</button>');
    const backfill = pages.taskPage({ title: 'Load', state: 'done', result: JSON.stringify({ fileMaps: true, lineId: 3, versionId: 12, version: '2.83', conceptMaps: result.conceptMaps }) });
    expect(backfill).toContain('The concept maps of <a href="/mappings/cs/3?version=12">version 2.83</a>');
    expect(backfill).toContain('<a href="/mappings/maps/5">http://loinc.org/cm/sct</a>');
    expect(pages.taskPage({ title: 'Load', state: 'done', result: JSON.stringify({ fileMaps: true, lineId: 3, versionId: 12, version: '2.83', conceptMaps: [] }) }))
      .toContain('version 2.83</a>: the file defines none');

    // the files page: the version loaded from each, and its concept maps
    const files = pages.filesPage([
      { name: 'loinc-2.83.db', present: true, size: 10, uri: 'http://loinc.org', header: { url: 'http://loinc.org', title: 'LOINC', version: '2.83', conceptCount: 5, fileMaps: 12 },
        loaded: { state: 'ready', line_id: 3, version_id: 12, version: '2.83', source: 'loinc-2.83.db', file_map_count: 11 } },
      { name: 'sct_loinc_20261021.db', present: true, size: 10, uri: 'http://snomed.info/sct', header: { url: 'http://snomed.info/sct', title: 'LOINC ext', version: '20261021', conceptCount: 5, fileMaps: 0 },
        loaded: { state: 'ready', line_id: 5, version_id: 30, version: '20261021', source: 'sct_loinc_20261021.db', file_map_count: 0 } },
      // downloaded to load it, and removed after: the version loaded from it
      { name: 'sct_intl_20260701.db', present: false, size: null, uri: 'http://snomed.info/sct', header: null,
        loaded: { state: 'ready', line_id: 4, version_id: 20, version: 'http://snomed.info/sct/900000000000207008/version/20260701', source: 'sct_intl_20260701.db', file_map_count: 0 } },
      { name: 'rxnorm.db', present: true, size: 10, uri: 'http://rx', header: { url: 'http://rx', title: 'Rx', version: '1', conceptCount: 5 }, loaded: null },
      // asked for: waiting, and being loaded (before the version is there, and once it is)
      { name: 'queued.db', present: true, size: 10, uri: 'http://q', header: { url: 'http://q', title: 'Q', version: '1', conceptCount: 5 }, loaded: null,
        task: { task_id: 71, state: 'queued', progress: null } },
      { name: 'running.db', present: false, size: null, uri: 'http://r', header: null, loaded: null,
        task: { task_id: 72, state: 'running', progress: 'Downloading <running.db>: 50 MB' } },
      { name: 'started.db', present: true, size: 10, uri: 'http://s', header: { url: 'http://s', title: 'S', version: '1', conceptCount: 5 },
        loaded: { state: 'loading', line_id: 6, version_id: 40, version: '1', source: 'started.db', file_map_count: 0 }, task: { task_id: 73, state: 'running', progress: 'Concepts' } }
    ], { csrf: 'c', canDownload: true });
    expect(files).toContain('<td><a href="/mappings/tasks/71">Queued</a></td>');
    expect(files).toContain('<a href="/mappings/tasks/72">Loading</a><div class="mappings-hint">Downloading &lt;running.db&gt;: 50 MB</div>');
    expect(files).toContain('<a href="/mappings/tasks/73">Loading</a><div class="mappings-hint">Concepts</div>');
    // only the file nobody asked for has the button
    expect((files.match(/files\/load/g) || []).length).toBe(1);
    expect(files).toContain('11 of 12 loaded <form method="post" action="/mappings/cs/3/versions/12/file-maps"');
    // a file that defines none: no button
    expect(files).toContain('The file defines none');
    expect(files).not.toContain('/versions/30/file-maps');
    expect(files).toContain('action="/mappings/cs/4/versions/20/file-maps"');
    expect(files).toContain('>20260701</td>');
    // (only running.db, which is still being downloaded: not the one loaded and removed)
    expect((files.match(/not downloaded/g) || []).length).toBe(1);
    expect((files.match(/file-maps/g) || []).length).toBe(2);

    // a load of a version's concept maps that was asked for: its state in place of the button, on both pages
    const version = { version_id: 11, version: '2.82', source: 'loinc-2.82.db', file_map_count: 3, file_maps_defined: 12, concept_count: 1, pin_count: 0 };
    const waiting = pages.settingsPage(line, [{ ...version, file_maps_task: { task_id: 81, state: 'queued', progress: null } }], { csrf: 'c' });
    expect(waiting).toContain('3 of 12 loaded <a href="/mappings/tasks/81">Queued</a>');
    expect(waiting).not.toContain('/versions/11/file-maps');
    expect(pages.settingsPage(line, [version], { csrf: 'c' })).toContain('/versions/11/file-maps');
    const busy = pages.filesPage([{ name: 'loinc-2.82.db', present: true, size: 10, uri: 'http://loinc.org', header: { url: 'http://loinc.org', title: 'LOINC', version: '2.82', conceptCount: 5, fileMaps: 12 },
      loaded: { state: 'ready', line_id: 3, version_id: 11, version: '2.82', source: 'loinc-2.82.db', file_map_count: 0, file_maps_task: { task_id: 82, state: 'running', progress: 'Map 4 of 12' } } }], { csrf: 'c', canDownload: true });
    expect(busy).toContain('<td><a href="/mappings/tasks/82">Loading</a><div class="mappings-hint">Map 4 of 12</div></td>');
    expect(busy).not.toContain('file-maps');

    const task = pages.taskPage({ title: 'Load', state: 'done', result: JSON.stringify(result) });
    expect(task).toContain('<a href="/mappings/maps/5">http://loinc.org/cm/sct</a></td><td>6,987</td>');
    expect(task).toContain('no: http://loinc.org/cm/rxnorm|2.83 is already loaded');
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

describe('mappings: URLs contracted in the lists', () => {
  const pagesModule = require('../../mappings/pages');
  const shown = (u) => pagesModule.contractedUrl(u);
  test('well known beginnings', () => {
    expect(shown('http://terminology.hl7.org/CodeSystem/v3-ActCode')).toBe('<code title="http://terminology.hl7.org/CodeSystem/v3-ActCode">' +
      '<span class="mappings-abbr" title="http://terminology.hl7.org/CodeSystem/">[THO]</span>v3-ActCode</code>');
    const text = (u) => shown(u).replace(/<[^>]*>/g, '');
    expect(text('http://hl7.org/fhir/administrative-gender')).toBe('[FHIR]/administrative-gender');
    expect(text('http://loinc.org')).toBe('[LOINC]');
    expect(text('http://snomed.info/sct')).toBe('[SCT]');
    expect(text('http://loinc.org/cm/sct')).toBe('[LOINC]sct');
    expect(text('http://snomed.info/sct?fhir_cm=900000000000526001')).toBe('[SCT]900000000000526001');
    // a map an edition defines: [SCT/<the edition's short code>], or its module when it isn't known
    expect(text('http://snomed.info/sct/11010000107/version/20261021?fhir_cm=11010000107')).toBe('[SCT/loinc]11010000107');
    expect(text('http://snomed.info/sct/731000124108/version/20260901?fhir_cm=900000000000526001')).toBe('[SCT/us]900000000000526001');
    expect(text('http://snomed.info/sct/999/version/20260101?fhir_cm=1')).toBe('[SCT/999]1');
    expect(text('https://www.cms.gov/Medicare/Coding/ICD10')).toBe('[CMS]/ICD10');
    expect(text('https://www.cms.gov/Medicare/x')).toBe('[CMS]/x');
    expect(text('http://terminology.hl7.org/fhir/CodeSystem/x')).toBe('[THO]/x');
    expect(text('http://hl7.org/fhir/ConceptMap/sc-account-status')).toBe('[FHIR]/sc-account-status');
    expect(text('http://hl7.org/fhir/CodeSystem/example')).toBe('[FHIR]/example');
    expect(text('http://hl7.org/fhir/CodeSystems')).toBe('[FHIR]/CodeSystems');
    expect(text('https://www.humanservices.gov.au/organisations/health-professionals/enablers/air-vaccine-code')).toBe('[AIR]/air-vaccine-code');
    expect(text('https://www.cdc.gov/nhsn/cdaportal/terminology/codesystem/hsloc.html')).toBe('[CDC]/hsloc.html');
    expect(text('http://www.cms.gov/Medicare/Coding/ICD10')).toBe('[CMS]/ICD10');
    expect(text('http://fhir.org/packages/fhir.tx.support/CodeSystem/x')).toBe('[FHIR-TX]/x');
    expect(text('https://fhir-terminology.ohdsi.org/ConceptMap/maps-to')).toBe('[OHDSI]/maps-to');
    // only a whole path segment; others as they are (escaped)
    expect(shown('http://hl7.org/fhirpath/x')).toBe('<code>http://hl7.org/fhirpath/x</code>');
    expect(shown('urn:x<y')).toBe('<code>urn:x&lt;y</code>');
  });

  test('SNOMED CT version URIs', () => {
    const text = (v) => pagesModule.contractedVersion(v).replace(/<[^>]*>/g, '');
    expect(pagesModule.contractedVersion('http://snomed.info/sct/900000000000207008/version/20260701'))
      .toBe('<span title="http://snomed.info/sct/900000000000207008/version/20260701"><span class="mappings-abbr">[intl]</span>/20260701</span>');
    expect(text('http://snomed.info/sct/731000124108/version/20260901')).toBe('[us]/20260901');
    expect(text('http://snomed.info/xsct/31000003106/version/20250909')).toBe('[test]/20250909');
    expect(text('http://snomed.info/sct/999/version/20260101')).toBe('[999]/20260101');
    expect(text('2.83')).toBe('2.83');
    expect(text(null)).toBe('');
  });

  test('the lists keep the whole URL for their filter', () => {
    const home = pagesModule.homePage([{ line_id: 1, uri: 'http://loinc.org', title: 'LOINC', visibility: 'public', version_count: 1 }], { canUpload: false, isManagerOf: () => false });
    expect(home).toContain('<tr data-filter-text="http://loinc.org">');
    expect(home).toContain('[LOINC]</span></code>');
    const maps = pagesModule.mapsPage([{ map_id: 4, url: 'http://loinc.org/cm/sct', name: 'X', visibility: 'public', group_count: 1, element_count: 1 }], { canUpload: false });
    expect(maps).toContain('<tr data-filter-text="http://loinc.org/cm/sct">');
    // the URL isn't a column: it is the name's tooltip
    expect(maps).toContain('<a href="/mappings/maps/4" title="http://loinc.org/cm/sct">X</a>');
    expect(maps).not.toContain('<th>URL</th>');
    expect(maps).toContain('<th>Concept Map</th><th>Source</th><th>Target</th><th>Version</th>');
    expect(maps).toContain('<td></td><td></td>');
    // the code systems each side: one held here by its name (an edition each), any other by its URL
    const sided = pagesModule.mapsPage([{ map_id: 4, url: 'http://loinc.org/cm/sct', name: 'X', visibility: 'public', group_count: 1, element_count: 1,
      sources: [{ uri: 'http://loinc.org', lines: [{ line_id: 1, uri: 'http://loinc.org', title: 'LO<INC' }] }],
      targets: [{ uri: 'http://snomed.info/sct', lines: [{ line_id: 2, uri: 'http://snomed.info/sct', title: 'SCT Intl' }, { line_id: 3, uri: 'http://snomed.info/sct', title: 'SCT US' }] },
        { uri: 'http://terminology.hl7.org/CodeSystem/x', lines: [] }] }], { canUpload: false });
    expect(sided).toContain('<tr data-filter-text="http://loinc.org/cm/sct http://loinc.org http://snomed.info/sct http://terminology.hl7.org/CodeSystem/x">');
    expect(sided).toContain('<td><a href="/mappings/cs/1" title="http://loinc.org">LO&lt;INC</a></td>');
    expect(sided).toContain('<td><a href="/mappings/cs/2" title="http://snomed.info/sct">SCT Intl</a><br><a href="/mappings/cs/3" title="http://snomed.info/sct">SCT US</a><br>' +
      '<code title="http://terminology.hl7.org/CodeSystem/x"><span class="mappings-abbr" title="http://terminology.hl7.org/CodeSystem/">[THO]</span>x</code></td>');
  });
});
