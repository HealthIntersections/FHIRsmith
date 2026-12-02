// Reading packages with tar 8 (Dec 2026: tar 7 had 16 high advisories, most of them ways for an
// archive's links to escape the folder it is extracted into). The package manager and the crawler
// unzip a package themselves, against the unpacked size limit (library/fhir/package-unzip.js),
// and give tar what is unzipped with maxDecompressionRatio: 1, so tar unzips nothing more
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { Pack, WriteEntry } = require('tar');
const { PackageManager } = require('../../../library/fhir/package-manager');
const PackageCrawler = require('../../../packages/package-crawler');
const { tgz } = require('../../packages/npm-registry-checks');

const pj = JSON.stringify({ name: 'ex.tar8', version: '1.0.0' });

async function tarOf(entries) {
  const p = new Pack();
  for (const e of entries) {
    p.add(e);
  }
  p.end();
  const chunks = [];
  for await (const c of p) {
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

describe('packages read with tar 8', () => {
  let tmp;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'package-tar8-'));
  });
  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  const crawler = () => {
    const c = Object.create(PackageCrawler.prototype);
    c.config = {};
    return c;
  };

  test('a package is extracted, and read by the crawler', async () => {
    const pm = new PackageManager(['http://127.0.0.1:1'], tmp);
    const data = tgz({ 'package/package.json': pj, 'package/ValueSet-x.json': '{"resourceType":"ValueSet","url":"http://ex.org/vs"}' });
    expect(await pm.extractToCache('ex.tar8', '1.0.0', data)).toBe('ex.tar8#1.0.0');
    expect(fs.readFileSync(path.join(tmp, 'ex.tar8#1.0.0', 'package', 'package.json'), 'utf8')).toBe(pj);
    const read = await crawler().unpackPackage(data);
    expect(read.meta['package.json']).toBe(pj);
    expect(read.resourceUrls).toEqual(['http://ex.org/vs']);
  });

  test('a second layer of gzip inside is refused, not unzipped', async () => {
    const inner = zlib.gzipSync(await tarOf([new WriteEntry({ path: 'package/package.json' }, pj),
      new WriteEntry({ path: 'package/big.json' }, ' '.repeat(2 * 1024 * 1024))]));
    const twice = zlib.gzipSync(inner);
    const pm = new PackageManager(['http://127.0.0.1:1'], tmp);
    await expect(pm.extractToCache('ex.tar8', '1.0.0', twice)).rejects.toThrow(/decompression ratio/);
    expect(await pm.checkCache('ex.tar8', '1.0.0')).toBeNull();
    await expect(crawler().unpackPackage(twice)).rejects.toThrow(/decompression ratio/);
  });

  test('a symbolic link out of the package folder writes nothing outside it', async () => {
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'package-tar8-outside-'));
    try {
      const data = zlib.gzipSync(await tarOf([
        new WriteEntry({ path: 'package/package.json' }, pj),
        new WriteEntry({ path: 'package/out', type: 'SymbolicLink', linkpath: outside }),
        new WriteEntry({ path: 'package/out/pwned.txt' }, 'x')
      ]));
      const pm = new PackageManager(['http://127.0.0.1:1'], tmp);
      await expect(pm.extractToCache('ex.tar8', '1.0.0', data)).rejects.toThrow();
      expect(fs.readdirSync(outside)).toEqual([]);
    } finally {
      fs.rmSync(outside, { recursive: true, force: true });
    }
  });

  test('what isn\'t gzip, or isn\'t a tar once unzipped, is refused', async () => {
    await expect(crawler().unpackPackage(Buffer.from('not gzip at all'))).rejects.toThrow(/could not unzip the package/);
    await expect(crawler().unpackPackage(zlib.gzipSync(Buffer.from('x'.repeat(4096))))).rejects.toThrow(/not a tar file once unzipped/);
  });
});
