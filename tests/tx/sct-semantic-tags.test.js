'use strict';

// The code system of SNOMED CT semantic tags (tx/sqlite-v2/sct-semantic-tags.js): the tags are
// derived from the fully specified names of each SNOMED CT file the library loads, and served as
// http://hl7.org/fhir/tools/CodeSystem/snomed-semantic-tags, with the editions and versions each
// tag was found in. The test file is a SNOMED CT edition built from the RF2 in tx/data/snomed.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { Library } = require('../../tx/library');
const folders = require('../../library/server/folder-setup');
const { mergeSnapshot } = require('../helpers/sqlite-v2-test-helpers');
const tags = require('../../tx/sqlite-v2/sct-semantic-tags');

const SRC = path.resolve(__dirname, '../../tx/data/snomed');
const NAME = 'sct-semantic-tags-test.db';
const VERSION = 'http://snomed.info/xsct/31000003106/version/20250909';

describe('SNOMED CT semantic tags: what counts as a tag', () => {
  test('the tag is the bracket that ends the name', () => {
    expect(tags.tagOf('Fever (finding)')).toBe('finding');
    expect(tags.tagOf('Abscess (morphologic abnormality)')).toBe('morphologic abnormality');
    expect(tags.tagOf('Hypertension (disorder) ')).toBe('disorder');
    expect(tags.tagOf('Entire heart (body structure) of (something) (regime/therapy)')).toBe('regime/therapy');
  });

  test('a name with no bracket at the end, or that is only a bracket, has none', () => {
    expect(tags.tagOf('Fever')).toBeNull();
    expect(tags.tagOf('Fever (finding) present')).toBeNull();
    expect(tags.tagOf('(finding)')).toBeNull();
    expect(tags.tagOf('Fever(finding)')).toBeNull();
  });

  test('a tag is letters, spaces and / - + only', () => {
    for (const t of ['finding', 'regime/therapy', 'OWL metadata concept', 'context-dependent category', 'aandoening']) {
      expect(tags.looksLikeTag(t)).toBe(true);
    }
    for (const t of ['16', '& [gallbladder]', 'Mental Capacity Act 2005', 'C/O symptom: [chest wall]', 'pneumonitis, allergic NOS', '+', 'a', '', ' finding']) {
      expect(tags.looksLikeTag(t)).toBe(false);
    }
  });

  test('the edition of a version', () => {
    expect(tags.editionOf('http://snomed.info/sct/900000000000207008/version/20260701')).toBe('http://snomed.info/sct/900000000000207008');
    expect(tags.editionOf('http://snomed.info/sct/900000000000207008')).toBe('http://snomed.info/sct/900000000000207008');
  });
});

describe('SNOMED CT semantic tags: the code system', () => {
  test('one concept for each tag, with the editions and versions it is used in', () => {
    const cs = tags.semanticTagCodeSystem([
      { version: 'http://snomed.info/sct/1/version/2026', tags: [{ tag: 'finding', count: 10 }, { tag: 'disorder', count: 9 }] },
      { version: 'http://snomed.info/sct/2/version/2026', tags: [{ tag: 'finding', count: 10 }, { tag: 'aandoening', count: 9 }] },
      { version: 'http://snomed.info/sct/1/version/2025', tags: [{ tag: 'finding', count: 10 }] }
    ]);
    expect(cs.url).toBe(tags.SYSTEM);
    expect(cs.content).toBe('complete');
    expect(cs.concept.map(c => c.code)).toEqual(['aandoening', 'disorder', 'finding']);
    const finding = cs.concept.find(c => c.code === 'finding');
    expect(finding.property.filter(p => p.code === 'edition').map(p => p.valueString)).toEqual(['http://snomed.info/sct/1', 'http://snomed.info/sct/2']);
    expect(finding.property.filter(p => p.code === 'version').map(p => p.valueString)).toEqual(
      ['http://snomed.info/sct/1/version/2025', 'http://snomed.info/sct/1/version/2026', 'http://snomed.info/sct/2/version/2026']);
    expect(cs.concept.find(c => c.code === 'aandoening').property.filter(p => p.code === 'edition').map(p => p.valueString)).toEqual(['http://snomed.info/sct/2']);
  });

  test('no SNOMED CT, no code system', () => {
    expect(tags.semanticTagCodeSystem([])).toBeNull();
    expect(tags.semanticTagCodeSystem([{ version: 'http://snomed.info/sct/1/version/2026', tags: [] }])).toBeNull();
  });
});

describe('SNOMED CT semantic tags: derived when the library loads a SNOMED CT file', () => {
  let tmpDir;

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sct-tags-'));
    mergeSnapshot(SRC, path.join(tmpDir, 'Snapshot'));
    const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');
    await importSnomedV2({ source: path.join(tmpDir, 'Snapshot'), dest: path.join(tmpDir, NAME), edition: '31000003106', version: '20250909',
      versionUri: VERSION, overwrite: true, log: () => {} });
    fs.copyFileSync(path.join(tmpDir, NAME), path.join(folders.subDir('terminology-cache'), NAME));
  }, 120000);

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  async function load(lines) {
    const yamlPath = path.join(tmpDir, 'library.yml');
    fs.writeFileSync(yamlPath, 'base:\n  url: https://storage.googleapis.com/tx-fhir-org\nsources:\n' + lines.map(l => `  - ${l}\n`).join(''));
    const log = { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() };
    const library = new Library(yamlPath, undefined, log, { addStat: jest.fn() });
    await library.load();
    return library;
  }

  async function tagSystems(library) {
    const found = [];
    for (const cp of library.codeSystemProviders) {
      for (const cs of await cp.listCodeSystems('5.0', null)) {
        if (cs.url === tags.SYSTEM) {
          found.push(cs);
        }
      }
    }
    return found;
  }

  test('a library with a SNOMED CT file has the code system, with the tags of the file', async () => {
    const library = await load([`snomed-v2!:${NAME}`]);
    const found = await tagSystems(library);
    expect(found.length).toBe(1);
    const json = found[0].jsonObj;
    const codes = json.concept.map(c => c.code);
    expect(codes).toEqual(expect.arrayContaining(['disorder', 'finding', 'procedure', 'body structure', 'morphologic abnormality']));
    for (const c of json.concept) {
      expect(tags.looksLikeTag(c.code)).toBe(true);
      expect(c.property.filter(p => p.code === 'version').map(p => p.valueString)).toEqual([VERSION]);
      expect(c.property.filter(p => p.code === 'edition').map(p => p.valueString)).toEqual(['http://snomed.info/xsct/31000003106']);
    }
  }, 120000);

  test('a library with no SNOMED CT file does not have it', async () => {
    const library = await load(['internal:lang']);
    expect(await tagSystems(library)).toEqual([]);
  }, 120000);
});
