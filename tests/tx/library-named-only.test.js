'use strict';

// Library: a source marked `?` is used only when a request names its version. Two OMOP files
// side by side, as on tx.fhir.org: a release (the fixture, written out as an Athena download and
// imported) and a cut of it with its own version, as the tx-ecosystem tests use. The cut is never
// the default, and its implicit maps answer only when the request names its version.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { Library } = require('../../tx/library');
const { Provider } = require('../../tx/provider');
const folders = require('../../library/server/folder-setup');
const { importOmopV2FromAthena } = require('../../tx/importers/import-omop-v2.module');
const { FIXTURE, writeAthena } = require('../helpers/omop-athena');

const URI = 'https://fhir-terminology.ohdsi.org';
const CM = `${URI}/ConceptMap/`;
const RELEASE = '20240716';
const CUT = '20240716-test';
const FULL_NAME = 'library-named-only-full-test.db';
const CUT_NAME = 'library-named-only-cut-test.db';
const ICD_Z824 = '1576196'; // Maps to 4148407, in both files (a seed of the cut)
const METADATA = [[1576196, 4148407, 'Maps to', 'exactMatch']];
const ctx = { deadCheck() {} };

let tmpDir;

beforeAll(async () => {
  tmpDir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'lib-named-only-'));
  writeAthena(FIXTURE, path.join(tmpDir, 'athena'), { metadata: METADATA });
  const cache = folders.subDir('terminology-cache');
  await importOmopV2FromAthena({ source: path.join(tmpDir, 'athena'), dest: path.join(cache, FULL_NAME), overwrite: true, log: () => {} });
  const seeds = path.join(tmpDir, 'seeds.txt');
  fs.writeFileSync(seeds, `${ICD_Z824}\n`);
  await importOmopV2FromAthena({ source: path.join(tmpDir, 'athena'), dest: path.join(cache, CUT_NAME), seeds, version: CUT, overwrite: true, log: () => {} });
}, 120000);

afterAll(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  for (const name of [FULL_NAME, CUT_NAME]) {
    fs.rmSync(path.join(folders.subDir('terminology-cache'), name), { force: true });
  }
});

const libraries = [];
afterEach(async () => {
  for (const library of libraries.splice(0)) {
    await library.close();
  }
});

async function load(lines) {
  const yamlPath = path.join(tmpDir, 'library.yml');
  fs.writeFileSync(yamlPath, 'base:\n  url: https://storage.googleapis.com/tx-fhir-org\nsources:\n' + lines.map(l => `  - ${l}\n`).join(''));
  const log = { info: jest.fn(), error: jest.fn(), warn: jest.fn(), debug: jest.fn() };
  const library = new Library(yamlPath, undefined, log, { addStat: jest.fn() });
  libraries.push(library);
  await library.load();
  return library;
}

// the Provider methods over the library's factories, without the packages an endpoint loads
function providerOf(library) {
  const p = Object.create(Provider.prototype);
  p.codeSystemFactories = library.codeSystemFactories;
  p.conceptMapProviders = [];
  return p;
}

// the versions of the maps $translate is offered, OMOP to OMOP, for Z82.4
async function translationMaps(provider, sourceVersion, target = URI) {
  const maps = [];
  await provider.findConceptMapForTranslation(ctx, maps, URI, sourceVersion, null, null, target, ICD_Z824);
  return maps.map(m => `${m.url}|${m.version}`);
}

describe('Library: a source used only when named (?)', () => {
  test('the cut is registered under its version, never as the default, wherever it is listed', async () => {
    for (const lines of [[`omop-v2:${FULL_NAME}`, `omop-v2?:${CUT_NAME}`], [`omop-v2?:${CUT_NAME}`, `omop-v2:${FULL_NAME}`]]) {
      const library = await load(lines);
      const full = library.codeSystemFactories.get(`${URI}|${RELEASE}`);
      const cut = library.codeSystemFactories.get(`${URI}|${CUT}`);
      expect(cut.namedOnly).toBe(true);
      expect(full.namedOnly).toBeUndefined();
      expect(library.codeSystemFactories.get(URI)).toBe(full);
    }
  });

  test('alone, the cut has no default: a request without a version doesn\'t reach it', async () => {
    const library = await load([`omop-v2?:${CUT_NAME}`]);
    expect(library.codeSystemFactories.has(URI)).toBe(false);
    expect(library.codeSystemFactories.get(`${URI}|${CUT}`).namedOnly).toBe(true);
    const provider = providerOf(library);
    // still the server's own code system: a client can't send its own copy without the role
    expect(provider.specialCodeSystem(URI)).toBe('provider');
    expect(await translationMaps(provider, null)).toEqual([]);
    expect(await translationMaps(provider, CUT)).toEqual([`${CM}maps-to|${CUT}`]);
  });

  test('$translate: the release answers unless the source or target version names the cut', async () => {
    const provider = providerOf(await load([`omop-v2?:${CUT_NAME}`, `omop-v2:${FULL_NAME}`]));
    expect(await translationMaps(provider, null)).toEqual([`${CM}maps-to|${RELEASE}`]);
    expect(await translationMaps(provider, RELEASE)).toEqual([`${CM}maps-to|${RELEASE}`]);
    expect(await translationMaps(provider, CUT)).toEqual([`${CM}maps-to|${CUT}`]);
    expect(await translationMaps(provider, null, `${URI}|${CUT}`)).toEqual([`${CM}maps-to|${CUT}`]);
    expect(await translationMaps(provider, null, `${URI}|${RELEASE}`)).toEqual([`${CM}maps-to|${RELEASE}`]);
  });

  test('a map read by URL: the cut\'s only when its version is given', async () => {
    const provider = providerOf(await load([`omop-v2?:${CUT_NAME}`, `omop-v2:${FULL_NAME}`]));
    expect((await provider.findConceptMap(ctx, `${CM}maps-to`, null)).version).toBe(RELEASE);
    expect((await provider.findConceptMap(ctx, `${CM}maps-to`, CUT)).version).toBe(CUT);
    const alone = providerOf(await load([`omop-v2?:${CUT_NAME}`]));
    expect(await alone.findConceptMap(ctx, `${CM}maps-to`, null)).toBeUndefined();
  });

  test('? and ! together, and ? on the internal code systems, are refused', async () => {
    await expect(load([`omop-v2!?:${CUT_NAME}`])).rejects.toThrow('either the default (!) or used only when named (?), not both');
    await expect(load(['internal?:lang'])).rejects.toThrow('doesn\'t apply to the internal code systems');
  });
});
