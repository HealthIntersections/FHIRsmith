// The mappings module's sqlite-v2 terminology files: reading one (a small file made from the
// format's own schema.sql), the closure, and the list of files on the server.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');
const { makeV2File } = require('./v2-file');
const { v2Source, readV2Header } = require('../../mappings/cs-v2');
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
    await expect(check(['sct_a-v2.cache'], null)).rejects.toThrow(/no tx library/);
    await expect(check(['sct_a-v2.cache'], path.join(dir, 'missing.yml'))).rejects.toThrow(/Can't read the tx library/);
  });
});

