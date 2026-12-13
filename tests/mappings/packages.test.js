// Loading FHIR packages into the mappings module (mappings/packages.js, and the module's loadPackage)

const fs = require('fs');
const os = require('os');
const path = require('path');
const tar = require('tar');
const { parsePackageRef, isGzip, fhirVersionOf, unpack, readPackage } = require('../../mappings/packages');
const MappingsModule = require('../../mappings/mappings');

let tmp;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-pkg-'));
});
afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

/** A package .tgz: files is {name: content} under package/ */
async function makePackage(files) {
  const src = path.join(tmp, 'src');
  fs.mkdirSync(path.join(src, 'package'), { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(src, 'package', name), typeof content === 'string' ? content : JSON.stringify(content));
  }
  const file = path.join(tmp, 'p.tgz');
  await tar.create({ gzip: true, cwd: src, file }, ['package']);
  return fs.readFileSync(file);
}

const manifest = { name: 'example.terms', version: '1.0.0', fhirVersions: ['4.0.1'] };
const cs = (url) => ({ resourceType: 'CodeSystem', url, version: '1', status: 'active', content: 'complete', concept: [{ code: 'a' }] });
const cm = { resourceType: 'ConceptMap', url: 'http://example.org/cm', version: '1' };

describe('mappings: packages', () => {
  test('package references', () => {
    expect(parsePackageRef('hl7.terminology.r4')).toEqual({ id: 'hl7.terminology.r4', version: null });
    expect(parsePackageRef(' hl7.terminology.r4#6.1.0 ')).toEqual({ id: 'hl7.terminology.r4', version: '6.1.0' });
    expect(parsePackageRef('hl7.terminology.r4@latest')).toEqual({ id: 'hl7.terminology.r4', version: null });
    expect(parsePackageRef('a#1.0.0-ballot+20260101')).toEqual({ id: 'a', version: '1.0.0-ballot+20260101' });
    for (const bad of ['', '../x', 'a/b', 'a#../1', 'a#1/2', '#1.0', 'a b', 'a#1 2', null]) {
      expect(parsePackageRef(bad)).toBeNull();
    }
  });

  test('FHIR versions, and telling a package from a resource', () => {
    expect([fhirVersionOf('3.0.2'), fhirVersionOf('4.0.1'), fhirVersionOf('4.3.0'), fhirVersionOf('5.0.0'), fhirVersionOf('1.0.2'), fhirVersionOf(undefined)])
      .toEqual(['R3', 'R4', 'R4', 'R5', null, null]);
    expect(isGzip(Buffer.from([0x1f, 0x8b, 8, 0]))).toBe(true);
    expect(isGzip(Buffer.from('{"resourceType":"CodeSystem"}'))).toBe(false);
  });

  test('reading a package: by its index, and without one', async () => {
    const data = await makePackage({
      'package.json': manifest,
      '.index.json': { 'index-version': 1, files: [
        { filename: 'CodeSystem-a.json', resourceType: 'CodeSystem' },
        { filename: 'ConceptMap-m.json', resourceType: 'ConceptMap' },
        { filename: 'ValueSet-v.json', resourceType: 'ValueSet' },
        // hostile index entries are ignored
        { filename: '../../etc/passwd.json', resourceType: 'CodeSystem' },
        { filename: 'other/CodeSystem-b.json', resourceType: 'CodeSystem' }
      ] },
      'CodeSystem-a.json': cs('http://example.org/a'),
      'ConceptMap-m.json': cm,
      'ValueSet-v.json': { resourceType: 'ValueSet' }
    });
    await unpack(data, path.join(tmp, 'out'));
    const pkg = await readPackage(path.join(tmp, 'out'));
    expect([pkg.id, pkg.version, pkg.fhirVersion]).toEqual(['example.terms', '1.0.0', 'R4']);
    expect(pkg.codeSystems).toEqual(['CodeSystem-a.json']);
    expect(pkg.conceptMaps).toEqual(['ConceptMap-m.json']);
    await expect(pkg.load('../package.json')).rejects.toThrow(/Not a file/);

    fs.rmSync(path.join(tmp, 'out', 'package', '.index.json'));
    const noIndex = await readPackage(path.join(tmp, 'out'));
    expect(noIndex.codeSystems).toEqual(['CodeSystem-a.json']);
    expect(noIndex.conceptMaps).toEqual(['ConceptMap-m.json']);
  });

  test('an upload that is not a package, or unpacks outside its folder, is refused', async () => {
    await expect(unpack(Buffer.from([0x1f, 0x8b, 8, 0, 1, 2, 3]), path.join(tmp, 'bad'))).rejects.toThrow();
    fs.mkdirSync(path.join(tmp, 'empty', 'package'), { recursive: true });
    await expect(readPackage(path.join(tmp, 'empty'))).rejects.toThrow(/Not a FHIR package/);

    // a .. entry in the tar
    const src = path.join(tmp, 'evil', 'a');
    fs.mkdirSync(src, { recursive: true });
    fs.writeFileSync(path.join(tmp, 'evil', 'x.json'), '{}');
    const file = path.join(tmp, 'evil.tgz');
    await tar.create({ gzip: true, cwd: src, file, preservePaths: true }, ['../x.json']);
    await expect(unpack(fs.readFileSync(file), path.join(tmp, 'evil-out'))).rejects.toThrow();
    expect(fs.existsSync(path.join(tmp, 'x.json'))).toBe(false);
  });

  test('loading: code systems, then maps; each one loaded or skipped with the reason', async () => {
    const data = await makePackage({
      'package.json': manifest,
      'CodeSystem-a.json': cs('http://example.org/a'),
      'CodeSystem-b.json': cs('http://example.org/b'),
      'ConceptMap-m.json': cm
    });
    await unpack(data, path.join(tmp, 'out'));
    const order = [];
    const module = {
      isMapper: () => true,
      loadCodeSystemResource: async (task, ctx, json, fhirVersion) => {
        order.push(json.url);
        expect(fhirVersion).toBe('R4');
        if (json.url.endsWith('/b')) {
          throw new Error('The version is already loaded');
        }
        return { lineId: 3, versionId: 7, concepts: 1 };
      },
      loadMapResource: async (task, ctx, json) => {
        order.push(json.url);
        return { mapId: 2, elements: 5 };
      }
    };
    const uris = [];
    const ctx = { progress: async () => {}, setUri: async (u) => uris.push(u) };
    const r = await MappingsModule.prototype.loadPackage.call(module, { task_id: 1, user_id: null }, ctx, path.join(tmp, 'out'));
    expect(order).toEqual(['http://example.org/a', 'http://example.org/b', 'http://example.org/cm']);
    expect(r).toMatchObject({ package: 'example.terms#1.0.0', fhirVersion: 'R4', loaded: 2, skipped: 1 });
    expect(r.codeSystems[1]).toMatchObject({ url: 'http://example.org/b', skipped: 'The version is already loaded' });
    expect(r.conceptMaps[0]).toMatchObject({ url: 'http://example.org/cm', mapId: 2, elements: 5 });
    expect(uris[uris.length - 1]).toBeNull();

    // not a mapper: the maps are skipped, not read
    module.isMapper = () => false;
    order.length = 0;
    const r2 = await MappingsModule.prototype.loadPackage.call(module, { task_id: 1, user_id: null }, ctx, path.join(tmp, 'out'));
    expect(order).not.toContain('http://example.org/cm');
    expect(r2.conceptMaps).toEqual([{ file: 'ConceptMap-m.json', skipped: 'only mappers load ConceptMaps' }]);
  });

  test('the task page shows what was loaded and skipped, escaped', () => {
    const { taskPage, uploadPage } = require('../../mappings/pages');
    const result = { package: 'p#1', fhirVersion: 'R4', loaded: 1, skipped: 1,
      codeSystems: [{ file: 'a.json', url: 'http://x/a', version: '1', lineId: 3, versionId: 7, concepts: 12 },
        { file: 'b.json', url: '<script>x</script>', skipped: 'bad <b>' }], conceptMaps: [] };
    const h = taskPage({ title: 'Load', state: 'done', result: JSON.stringify(result) });
    expect(h).toContain('1 loaded, 1 skipped');
    expect(h).toContain('/mappings/cs/3?version=7');
    expect(h).toContain('skipped: bad &lt;b&gt;');
    expect(h).not.toContain('<script>x');
    expect(uploadPage({ csrf: 't', fhirVersions: ['R4'], canMaps: true })).toContain('action="/mappings/packages"');
  });

  test('a package for a FHIR version the module does not read is refused', async () => {
    await unpack(await makePackage({ 'package.json': { ...manifest, fhirVersions: ['1.0.2'] } }), path.join(tmp, 'out'));
    await expect(MappingsModule.prototype.loadPackage.call({}, { task_id: 1 }, {}, path.join(tmp, 'out'))).rejects.toThrow(/only R3, R4 and R5/);
  });
});
