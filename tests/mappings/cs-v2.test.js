// The mappings module's sqlite-v2 terminology files: reading one (a small file made from the
// format's own schema.sql), the closure, and the list of files on the server.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');
const { makeV2File } = require('./v2-file');
const { v2Source, readV2Header, readV2HeaderOffThread } = require('../../mappings/cs-v2');

/**
 * The maps a file source gives (maps(): an async generator, each group's elements batches read from a
 * worker as they are used), with each group's elements read into an array, and counted
 */
async function allOf(generator) {
  const out = [];
  for await (const m of generator) {
    const counts = { groups: m.groups.length, elements: 0, targets: 0, noMap: 0, merged: 0 };
    for (const g of m.groups) {
      const elements = [];
      for await (const batch of g.elements) {
        elements.push(...batch);
      }
      g.elements = elements;
      counts.elements += elements.length;
      counts.targets += elements.reduce((n, e) => n + e.targets.length, 0);
    }
    out.push({ ...m, counts });
  }
  return out;
}
const { closureOf } = require('../../mappings/cs-content');
const { ServerFiles, safeName } = require('../../mappings/server-files');
const { releaseOrder } = require('../../mappings/cs-store');

let dir;
beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-v2-'));
});
afterAll(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('mappings: reading a terminology file', () => {
  test('header, properties, concepts, edges', () => {
    const file = path.join(dir, 'ex-v2.db');
    makeV2File(file);
    expect(readV2Header(file)).toMatchObject({ url: 'http://example.org/v2', version: '1.0', edition: '', versionAlgorithm: 'natural',
      isA: true, conceptCount: 4, source: 'ex-v2.db', status: 'active' });

    const s = v2Source(file);
    try {
      // not the hierarchy, nor the virtual child property
      expect(s.properties.map(p => [p.code, p.type, p.description])).toEqual([['hasX', 'code', 'Has X'], ['status', 'code', null]]);
      const concepts = [...s.concepts()].flat();
      expect(concepts.map(c => [c.code, c.inactive])).toEqual([['A', false], ['B', false], ['C', false], ['D', true]]);
      const a = concepts[0];
      expect(a.definition).toBe('The first');
      expect(a.designations).toEqual([{ language: 'en', useSystem: 'http://example.org/uses', useCode: 'syn', useDisplay: 'Synonym', value: 'Alpha' }]);
      expect(a.properties).toEqual([{ code: 'status', type: 'code', value: 'ACTIVE', system: null, display: 'Active', group: null }]);
      expect(concepts[2].properties).toEqual([{ code: 'hasX', type: 'code', value: 'A', system: null, display: null, group: 1 }]);
      // D has no active term: its inactive ones
      expect(concepts[3].designations.map(d => d.value)).toEqual(['Old delta']);
      // active links of the hierarchy only
      expect([...s.edges()].flat().sort()).toEqual([['B', 'A'], ['C', 'B']]);
      expect(s.closure).toBeNull();
    } finally {
      s.close();
    }
  });

  test('the concept maps the file defines (meta implicitMaps)', async () => {
    const plain = path.join(dir, 'no-maps-v2.db');
    makeV2File(plain);
    const none = v2Source(plain);
    try {
      expect(await allOf(none.maps())).toEqual([]);
      expect(readV2Header(plain).fileMaps).toBe(0);
    } finally {
      none.close();
    }

    const file = path.join(dir, 'maps-v2.db');
    makeV2File(file, { maps: true });
    // a copy downloaded to load it says the file's own name
    const copy = v2Source(file, 'ex-v2.db');
    try {
      expect(copy.header.source).toBe('ex-v2.db');
    } finally {
      copy.close();
    }
    const s = v2Source(file);
    try {
      const maps = await allOf(s.maps());
      // the header counts the maps it gives (not 'none' or Q: no rows)
      // (the load's source doesn't count them: maps() gives them; the header read for the pages does, off the main thread)
      expect(s.header.fileMaps).toBeNull();
      expect(readV2Header(file).fileMaps).toBe(maps.length);
      expect((await readV2HeaderOffThread(file)).fileMaps).toBe(2);
      expect(await readV2HeaderOffThread(path.join(dir, 'missing.db'))).toBeNull();
      // a map whose elements aren't read (it is loaded already) is skipped: the next one comes whole
      const urls = [];
      let second = null;
      for await (const m of s.maps()) {
        urls.push(m.header.url);
        if (urls.length === 2) {
          second = [];
          for (const g of m.groups) {
            for await (const batch of g.elements) {
              second.push(...batch.map(e => e.code));
            }
          }
        }
      }
      expect(urls).toEqual(maps.map(m => m.header.url));
      expect(second).toEqual(maps[1].groups.flatMap(g => g.elements.map(e => e.code)));
      // {base}{key} with mapping rows (not 'none': it has none), then A's association map (not Q: no such relation)
      expect(maps.map(m => [m.header.url, m.header.version, m.header.name])).toEqual([
        ['http://example.org/cm/other', '1.0', 'Ex other Concept Map'],
        ['http://example.org/v2?fhir_cm=A', '1.0', 'Ex Alpha Concept Map']]);
      // what people read: a system with no label is its URL, and the file's own its name
      expect(maps.map(m => m.header.title)).toEqual(['Ex to http://other.org', 'Ex: Alpha']);
      expect(JSON.parse(maps[0].header.resource).title).toBe('Ex to http://other.org');
      // the titles alone (for the maps loaded before they had them): every map the file plans, without reading its rows
      const titles = require('../../mappings/cs-v2').readV2MapTitles(file);
      expect(titles).toEqual(expect.arrayContaining([
        { url: 'http://example.org/cm/other', version: '1.0', title: 'Ex to http://other.org' },
        { url: 'http://example.org/v2?fhir_cm=A', version: '1.0', title: 'Ex: Alpha' }]));
      expect(await require('../../mappings/cs-v2').readV2MapTitlesOffThread(file)).toEqual(titles);
      expect(require('../../mappings/cs-v2').readV2MapTitles(path.join(dir, 'missing.db'))).toBeNull();
      const [other, assoc] = maps;
      // a group for each version the rows name; the file's equivalences as R5 relationships from its side
      expect(other.groups.map(g => [g.seq, g.source, g.target])).toEqual([
        [0, { uri: 'http://example.org/v2', version: '1.0' }, { uri: 'http://other.org', version: null }],
        [1, { uri: 'http://example.org/v2', version: '1.0' }, { uri: 'http://other.org', version: 'v9' }]]);
      expect(other.groups.map(g => g.elements.map(e => [e.code, e.display, e.targets.map(t => [t.code, t.display, t.relationship])]))).toEqual([
        [['A', 'Alpha', [['o1', 'Other one', 'equivalent']]]],
        [['B', 'Bravo', [['o2', null, 'source-is-broader-than-target']]]]]);
      expect(other.counts).toEqual({ groups: 2, elements: 2, targets: 2, noMap: 0, merged: 0 });
      expect(other.attributes).toEqual([]);
      expect(JSON.parse(other.header.resource)).toMatchObject({ resourceType: 'ConceptMap', url: 'http://example.org/cm/other', version: '1.0' });
      // the active records with a target, this system to itself, with the relationship the file gives
      expect(assoc.groups.map(g => [g.source, g.target])).toEqual([[{ uri: 'http://example.org/v2', version: '1.0' }, { uri: 'http://example.org/v2', version: '1.0' }]]);
      expect(assoc.groups[0].elements.map(e => [e.code, e.targets.map(t => [t.code, t.display, t.relationship])])).toEqual([['D', [['B', 'Bravo', 'equivalent']]]]);
    } finally {
      s.close();
    }
  });

  test('SNOMED CT: the maps from alternate identifiers that are codes of another system', async () => {
    const file = path.join(dir, 'ids-v2.db');
    makeV2File(file, { url: 'http://snomed.info/sct', version: 'http://snomed.info/sct/M/version/20260101', edition: 'M', identifiers: true });
    expect(readV2Header(file).fileMaps).toBe(1);
    const s = v2Source(file);
    try {
      const maps = await allOf(s.maps());
      // as the tx server serves it (tx/sqlite-v2/snomed.js _identifierMap): <version>?fhir_cm=<module>
      expect(maps.map(m => [m.header.url, m.header.version, m.header.name])).toEqual([
        ['http://snomed.info/sct/M/version/20260101?fhir_cm=M', 'http://snomed.info/sct/M/version/20260101', 'SNOMED CT Mod Concept Map']]);
      expect(maps[0].header.title).toBe('SNOMED CT Mod to http://other.org');
      // the module's concepts only (not B), the scheme with a system only (not D's), equivalent
      expect(maps[0].groups.map(g => [g.source, g.target, g.elements.map(e => [e.code, e.targets.map(t => [t.code, t.relationship])])])).toEqual([
        [{ uri: 'http://snomed.info/sct', version: 'http://snomed.info/sct/M/version/20260101' }, { uri: 'http://other.org', version: null },
          [['A', [['x-1', 'equivalent']]], ['C', [['x-3', 'equivalent']]]]]]);
    } finally {
      s.close();
    }
    // not a SNOMED CT file: none
    const plain = path.join(dir, 'ids-plain-v2.db');
    makeV2File(plain, { identifiers: true });
    const db = new Database(plain);
    db.prepare("DELETE FROM meta WHERE key = 'grammar'").run();
    db.close();
    expect(readV2Header(plain).fileMaps).toBe(0);
  });

  test('a file the sqlite-v2 builder writes', () => {
    const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
    const file = path.join(dir, 'built-v2.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/built', version: '2.0', name: 'Built', hierarchyMeaning: 'is-a',
      resource: { resourceType: 'CodeSystem', id: 'built', url: 'http://example.org/built', version: '2.0', status: 'draft', versionAlgorithmString: 'semver' } });
    const parent = b.property({ code: 'parent', shape: 'link', subsumption: true });
    const colour = b.property({ code: 'colour', shape: 'literal', fhirType: 'string' });
    const store = b.property({ code: 'store', shape: 'link', internal: true });
    b.property({ code: 'never', shape: 'literal', fhirType: 'string' });
    const a = b.concept('A', { display: 'Alpha' });
    const c = b.concept('C', { display: 'Charlie' });
    b.item(a, { language: 'en', text: 'Alpha', preferred: true });
    b.link(c, parent, a);
    b.link(c, store, a);
    b.literal(c, colour, 'red');
    b.reading({ meta: { version: { match: 'prefix' } }, filters: [] });
    b.finish();
    expect(readV2Header(file)).toMatchObject({ url: 'http://example.org/built', version: '2.0', versionAlgorithm: 'semver', status: 'draft', conceptCount: 2 });
    const s = v2Source(file);
    try {
      // not the hierarchy, the internal row or the row with no values
      expect(s.properties.map(p => p.code)).toEqual(['colour']);
      const concepts = [...s.concepts()].flat();
      expect(concepts.find(x => x.code === 'C').properties).toEqual([{ code: 'colour', type: 'string', value: 'red', system: null, display: null, group: null }]);
      expect([...s.edges()].flat()).toEqual([['C', 'A']]);
    } finally {
      s.close();
    }
  });

  test('a file that is not a terminology file has no header', () => {
    const file = path.join(dir, 'other.db');
    const db = new Database(file);
    db.exec('CREATE TABLE x (y INTEGER)');
    db.close();
    expect(readV2Header(file)).toBeNull();
    // a terminology file whose import did not finish (no meta complete)
    const part = path.join(dir, 'part-v2.db');
    makeV2File(part);
    const w = new Database(part);
    w.prepare("DELETE FROM meta WHERE key = 'complete'").run();
    w.close();
    expect(readV2Header(part)).toBeNull();
    expect(() => v2Source(part)).toThrow(/incomplete terminology file/);
    fs.writeFileSync(path.join(dir, 'junk.cache'), 'not sqlite at all');
    expect(readV2Header(path.join(dir, 'junk.cache'))).toBeNull();
  });

  test('OMOP: the Maps to maps, within OMOP and between two vocabularies through it', async () => {
    const { importOmopV2FromAthena } = require('../../tx/importers/import-omop-v2.module');
    const { FIXTURE, writeAthena } = require('../helpers/omop-athena');
    const file = path.join(dir, 'omop-v2.db');
    writeAthena(FIXTURE, path.join(dir, 'omop-athena'));
    await importOmopV2FromAthena({ source: path.join(dir, 'omop-athena'), dest: file, overwrite: true, log: () => {} });
    const CM = 'https://fhir-terminology.ohdsi.org/ConceptMap/';
    const s = v2Source(file);
    try {
      const maps = await allOf(s.maps());
      expect(readV2Header(file).fileMaps).toBe(maps.length);
      const byUrl = new Map(maps.map(m => [m.header.url, m]));
      // within: OMOP -> OMOP (the fixture: 18 Maps to rows and 1 Maps to value row between two concepts)
      const within = byUrl.get(`${CM}maps-to`);
      expect(within.groups.map(g => [g.source.uri, g.target.uri])).toEqual([['https://fhir-terminology.ohdsi.org', 'https://fhir-terminology.ohdsi.org']]);
      expect(within.groups[0].elements.reduce((n, e) => n + e.targets.length, 0)).toBe(18);
      expect(within.groups[0].elements.find(e => e.code === '1576196').targets.map(t => [t.code, t.display, t.relationship]))
        .toEqual([['4148407', 'FH: Cardiovascular disease', 'related-to']]);
      expect(byUrl.get(`${CM}maps-to-value`).groups[0].elements.map(e => [e.code, e.targets.map(t => t.code)])).toEqual([['4077225', ['4265600']]]);
      // through: ICD-10-CM -> SNOMED CT and LOINC -> SNOMED CT, as the tx server serves them
      const through = maps.filter(m => m.header.url.includes('-maps-to-')).map(m => m.header.url).sort();
      expect(through).toEqual([`${CM}44819098-maps-to-44819097`, `${CM}44819102-maps-to-44819097`]);
      const icd = byUrl.get(`${CM}44819098-maps-to-44819097`);
      expect(icd.groups.map(g => [g.source, g.target, g.elements.map(e => [e.code, e.targets.map(t => [t.code, t.display, t.relationship])])])).toEqual([
        [{ uri: 'http://hl7.org/fhir/sid/icd-10-cm', version: null }, { uri: 'http://snomed.info/sct', version: null },
          [['Z82.4', [['266894000', 'FH: Cardiovascular disease', 'related-to']]]]]]);
    } finally {
      s.close();
    }
  });
});

describe('mappings: the titles of the maps a terminology file defines', () => {
  const N = require('../../tx/sqlite-v2/implicit-map-names');
  const OMOP = 'https://fhir-terminology.ohdsi.org';
  const spec = { base: `${OMOP}/ConceptMap/`, through: { key: 'maps-to', property: 'maps-to' } };
  test('systems by what people call them, not the file\'s keys', () => {
    // (the name is OMOP_Concepts 44819098 maps-to 44819097 Concept Map)
    expect(N.throughName('OMOP_Concepts', spec, '44819098', '44819097')).toBe('OMOP_Concepts 44819098 maps-to 44819097 Concept Map');
    expect(N.throughTitle('OMOP_Concepts', OMOP, spec, 'http://hl7.org/fhir/sid/icd-10-cm', 'http://snomed.info/sct'))
      .toBe('ICD-10-CM to SNOMED CT (through OMOP "Maps to")');
    expect(N.mapsTitle('OMOP_Concepts', OMOP, 'http://snomed.info/sct')).toBe('OMOP to SNOMED CT');
    expect(N.mapsTitle('LOINC', 'http://loinc.org', 'http://snomed.info/sct')).toBe('LOINC to SNOMED CT');
    expect(N.withinTitle('OMOP_Concepts', OMOP, 'maps-to-value')).toBe('OMOP "Maps to value" (OMOP to OMOP)');
    expect(N.associationTitle('SNOMED_CT', 'http://snomed.info/sct', 'REPLACED BY')).toBe('SNOMED CT: REPLACED BY');
    expect(N.identifierTitle('LOINC Extension module', ['http://loinc.org'])).toBe('SNOMED CT LOINC Extension module to LOINC');
  });
  test('a system with no label: its URL, and the file\'s own its name', () => {
    expect(N.mapsTitle('Ex', 'http://example.org/v2', 'http://other.org')).toBe('Ex to http://other.org');
    // (not a property of Object.prototype)
    expect(N.systemLabel('constructor')).toBe('constructor');
    expect(N.systemLabel('toString', 'Mine')).toBe('Mine');
  });
});

describe('mappings: closure and SNOMED CT version order', () => {
  test('closure: every ancestor once, safe with cycles', () => {
    const pairs = [...closureOf([[3, 2], [2, 1], [3, 1], [4, 3]])].map(p => p.join('>')).sort();
    expect(pairs).toEqual(['1>2', '1>3', '1>4', '2>3', '2>4', '3>4']);
    expect([...closureOf([['x', 'y'], ['y', 'x']])].map(p => p.join('>')).sort()).toEqual(['x>y', 'y>x']);
  });

  test('SNOMED CT versions by their dates', () => {
    const v = (id, date) => ({ version_id: id, version: `http://snomed.info/sct/900000000000207008/version/${date}`, version_algorithm: null });
    expect(releaseOrder([v(1, '20260701'), v(2, '20250201')]).map(x => x.version_id)).toEqual([2, 1]);
  });
});

describe('mappings: terminology files on the server', () => {
  test('the cache, and what the library names', async () => {
    const cache = path.join(dir, 'cache');
    fs.mkdirSync(cache);
    makeV2File(path.join(cache, 'sct_test-v2.cache'), { url: 'http://snomed.info/sct', version: 'http://snomed.info/sct/123/version/20260101', edition: '123' });
    fs.writeFileSync(path.join(cache, 'old.db'), 'not a terminology file');
    // a terminology file the library doesn't name: not listed (the tx server wouldn't have it)
    makeV2File(path.join(cache, 'other-v2.db'), { url: 'http://example.org/other', version: '1' });
    // settled: not being written
    const past = new Date(Date.now() - 10 * 60 * 1000);
    for (const f of fs.readdirSync(cache)) {
      fs.utimesSync(path.join(cache, f), past, past);
    }
    const library = path.join(dir, 'library.yml');
    fs.writeFileSync(library, ['base:', '  url: https://example.org/files', 'sources:', '  - internal:lang',
      '  - snomed-v2:sct_test-v2.cache', '  - loinc-v2!:Loinc_9.99-v2.db=loinc', '  - rxnorm-v2:../escape.db', ''].join('\n'));
    const files = new ServerFiles({ cacheDir: cache, librarySource: library });
    const list = await files.list();
    expect(list.map(f => [f.name, f.present, f.uri])).toEqual([
      ['Loinc_9.99-v2.db', false, 'http://loinc.org'],
      ['sct_test-v2.cache', true, 'http://snomed.info/sct']
    ]);
    expect(list[1].header.edition).toBe('123');
    expect(await files.find('../sct_test-v2.cache')).toBeNull();
    expect(await files.find('old.db')).toBeNull();
    expect(safeName('a/b')).toBe(false);
    expect(safeName('.hidden')).toBe(false);
    await expect(files.download('other.db', path.join(dir, 'x'), async () => {})).rejects.toThrow(/not a file the tx library names/);
  });

  test('headers are read once, several files at a time, and warm() reads them ahead', async () => {
    const cache = path.join(dir, 'cache-warm');
    fs.mkdirSync(cache);
    const names = ['a', 'b', 'c', 'd', 'e', 'f'].map(n => `sct_${n}-v2.cache`);
    names.forEach((n, i) => makeV2File(path.join(cache, n), { url: 'http://snomed.info/sct', version: `http://snomed.info/sct/${i}/version/20260101`, edition: String(i) }));
    const past = new Date(Date.now() - 10 * 60 * 1000);
    names.forEach(n => fs.utimesSync(path.join(cache, n), past, past));
    const library = path.join(dir, 'library-warm.yml');
    // (a file named twice is listed, and read, once)
    fs.writeFileSync(library, ['sources:', ...names.map(n => `  - snomed-v2:${n}`), `  - snomed:${names[0]}`, ''].join('\n'));
    const files = new ServerFiles({ cacheDir: cache, librarySource: library });
    let reads = 0, running = 0, most = 0;
    const read = files.headerOf.bind(files);
    files.headerOf = (name, stat) => {
      const cached = files.headers.has(name);
      const header = read(name, stat);
      if (!cached) {
        reads++;
        most = Math.max(most, ++running);
        header.then(() => running--, () => running--);
      }
      return header;
    };
    files.warm();
    // a request while the headers are being read waits for the same reads
    const list = await files.list();
    expect(list.map(f => f.name)).toEqual(names);
    expect(list.map(f => f.header.edition)).toEqual(['0', '1', '2', '3', '4', '5']);
    expect(reads).toBe(names.length);
    expect(most).toBeGreaterThan(1);
    expect(most).toBeLessThanOrEqual(4);
    await files.list();
    expect(reads).toBe(names.length);
  });

  test('start-up: the tx server named, and every terminology file loaded is in the library', async () => {
    const MappingsModule = require('../../mappings/mappings');
    const eps = [{ path: '/tx/r5', fhirVersion: '5.0' }, { path: '/tx/r4', fhirVersion: '4.0' }];
    expect(MappingsModule.checkTxServer(undefined, eps)).toBeNull();
    expect(MappingsModule.checkTxServer('/tx/r5/', eps)).toBe('/tx/r5');
    expect(() => MappingsModule.checkTxServer('/tx/r4', eps)).toThrow(/R5/);
    expect(() => MappingsModule.checkTxServer('/tx/r6', eps)).toThrow(/no endpoint/);
    expect(() => MappingsModule.checkTxServer('http://tx.fhir.org/r5', eps)).toThrow(/path/);
    expect(() => MappingsModule.checkTxServer('/tx/r5', null)).toThrow(/isn't enabled/);

    const library = path.join(dir, 'library2.yml');
    fs.writeFileSync(library, ['sources:', '  - snomed-v2:sct_a-v2.cache', ''].join('\n'));
    const check = (loaded, librarySource) => MappingsModule.prototype.checkLibrary.call({
      store: { versionsFromFiles: async () => loaded.map(source => ({ source, uri: 'http://snomed.info/sct', edition: '1', version: 'v' })) },
      serverFiles: new ServerFiles({ cacheDir: dir, librarySource })
    });
    await expect(check([], null)).resolves.toBeUndefined();
    await expect(check(['sct_a-v2.cache'], library)).resolves.toBeUndefined();
    await expect(check(['sct_a-v2.cache', 'sct_b-v2.cache'], library)).rejects.toThrow(/doesn't load these terminology files.*sct_b-v2.cache/);
    // the plain source types are the same ones (tx.fhir.org.yml names its files with them)
    const plain = path.join(dir, 'library3.yml');
    fs.writeFileSync(plain, ['sources:', '  - snomed!:sct_a-v2.cache', '  - loinc:loinc-9.db', '  - rxnorm:rxnorm-9.db', '  - ndc:ndc.db', ''].join('\n'));
    await expect(check(['sct_a-v2.cache'], plain)).resolves.toBeUndefined();
    expect((await new ServerFiles({ cacheDir: dir, librarySource: plain }).library()).sources).toEqual([
      { name: 'sct_a-v2.cache', type: 'snomed-v2', uri: 'http://snomed.info/sct' },
      { name: 'loinc-9.db', type: 'loinc-v2', uri: 'http://loinc.org' },
      { name: 'rxnorm-9.db', type: 'rxnorm-v2', uri: 'http://www.nlm.nih.gov/research/umls/rxnorm' }
    ]);
    // a version used only when named (?) is loaded all the same: its file is in the library
    const named = path.join(dir, 'library4.yml');
    fs.writeFileSync(named, ['sources:', '  - omop:omop-1.db', '  - omop?:omop-1-test.db', '  - omop!?:omop-bad.db', ''].join('\n'));
    expect((await new ServerFiles({ cacheDir: dir, librarySource: named }).library()).sources.map(s => [s.name, s.type])).toEqual([
      ['omop-1.db', 'omop-v2'], ['omop-1-test.db', 'omop-v2']]);
    await expect(check(['omop-1-test.db'], named)).resolves.toBeUndefined();
    await expect(check(['sct_a-v2.cache'], null)).rejects.toThrow(/no tx library/);
    await expect(check(['sct_a-v2.cache'], path.join(dir, 'missing.yml'))).rejects.toThrow(/Can't read the tx library/);
  });
});

