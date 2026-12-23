/**
 * Terminology files downloaded into terminology-cache (Library.getOrDownloadFile): <file>.downloading
 * is beside the file while it is being fetched, so that what a download that didn't finish left
 * behind is fetched again and not opened; a download that stops early or is short of its
 * Content-Length fails and leaves nothing under the file's name
 */
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { Library } = require('../../tx/library');

function fakeLog() {
  const lines = [];
  const add = level => msg => lines.push(`${level}: ${msg}`);
  return { lines, info: add('info'), warn: add('warn'), error: add('error'), debug: add('debug') };
}

const CONTENT = 'terminology file content '.repeat(4000);

describe('downloading terminology files', () => {
  let dir;
  let server;
  let base;
  let hits;
  let sawMarker;

  const exists = (name) => fs.existsSync(path.join(dir, name));

  function library(log = fakeLog()) {
    const yml = path.join(dir, 'library.yml');
    fs.writeFileSync(yml, 'base:\n  url: http://example.org/none\nsources: []\n');
    const lib = new Library(yml, null, log, null);
    lib.cacheFolder = dir;
    lib.baseUrl = base;
    return lib;
  }

  beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tx-download-'));
    hits = [];
    sawMarker = null;
    server = http.createServer((req, res) => {
      hits.push(req.url);
      const name = req.url.substring(1);
      if (name === 'good.db') {
        sawMarker = exists('good.db.downloading');
        res.writeHead(200, { 'Content-Length': Buffer.byteLength(CONTENT) });
        res.end(CONTENT);
      } else if (name === 'moved.db') {
        res.writeHead(302, { Location: '/good.db' });
        res.end();
      } else if (name === 'loop.db') {
        res.writeHead(302, { Location: '/loop.db' });
        res.end();
      } else if (name === 'cut.db') {
        // says more than it sends, then drops the connection
        res.writeHead(200, { 'Content-Length': Buffer.byteLength(CONTENT) });
        res.write(CONTENT.substring(0, 1000), () => res.destroy());
      } else if (name === 'cut-chunked.db') {
        res.writeHead(200);
        res.write(CONTENT.substring(0, 1000), () => res.destroy());
      } else {
        res.writeHead(404);
        res.end();
      }
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });

  afterEach(async () => {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('a file is downloaded with the marker beside it, which goes once it is all there', async () => {
    const lib = library();
    const fn = await lib.getOrDownloadFile('good.db');
    expect(fs.readFileSync(fn, 'utf8')).toBe(CONTENT);
    expect(sawMarker).toBe(true);
    expect(exists('good.db.downloading')).toBe(false);
    expect(lib.totalDownloaded).toBe(Buffer.byteLength(CONTENT));
    // there now: not fetched again
    await lib.getOrDownloadFile('good.db');
    expect(hits).toEqual(['/good.db']);
  });

  test('a redirect is followed, but not for ever', async () => {
    const lib = library();
    const fn = await lib.getOrDownloadFile('moved.db');
    expect(fs.readFileSync(fn, 'utf8')).toBe(CONTENT);
    await expect(lib.getOrDownloadFile('loop.db')).rejects.toThrow('Too many redirects');
    expect(exists('loop.db')).toBe(false);
    expect(exists('loop.db.downloading')).toBe(false);
  });

  test('a download cut short fails, and leaves no file', async () => {
    const lib = library();
    for (const name of ['cut.db', 'cut-chunked.db']) {
      await expect(lib.getOrDownloadFile(name)).rejects.toThrow(`Failed to download file ${name}`);
      expect(exists(name)).toBe(false);
      expect(exists(name + '.downloading')).toBe(false);
    }
    await expect(lib.getOrDownloadFile('missing.db')).rejects.toThrow('HTTP 404');
    expect(exists('missing.db')).toBe(false);
    expect(exists('missing.db.downloading')).toBe(false);
  });

  test('a file whose download did not finish is downloaded again', async () => {
    fs.writeFileSync(path.join(dir, 'good.db'), CONTENT.substring(0, 500));
    fs.writeFileSync(path.join(dir, 'good.db.downloading'), 'x');
    const log = fakeLog();
    const fn = await library(log).getOrDownloadFile('good.db');
    expect(fs.readFileSync(fn, 'utf8')).toBe(CONTENT);
    expect(exists('good.db.downloading')).toBe(false);
    expect(log.lines.some(l => l.startsWith('warn: good.db in the terminology cache is from a download that didn\'t finish'))).toBe(true);
  });

  test('a tx-worker leaves it to the master', async () => {
    fs.writeFileSync(path.join(dir, 'good.db'), CONTENT.substring(0, 500));
    fs.writeFileSync(path.join(dir, 'good.db.downloading'), 'x');
    const lib = library();
    lib.packageCachesReadOnly = true;
    await expect(lib.getOrDownloadFile('good.db')).rejects.toThrow('the master downloads it again');
    expect(fs.readFileSync(path.join(dir, 'good.db'), 'utf8')).toBe(CONTENT.substring(0, 500));
    expect(hits).toEqual([]);
  });

  test('first|second: a first file with a marker is not used', async () => {
    fs.writeFileSync(path.join(dir, 'full.db'), 'partial');
    fs.writeFileSync(path.join(dir, 'full.db.downloading'), 'x');
    const lib = library();
    expect(path.basename(await lib.getOrDownloadFile('full.db|good.db'))).toBe('good.db');
    fs.rmSync(path.join(dir, 'full.db.downloading'));
    expect(path.basename(await lib.getOrDownloadFile('full.db|good.db'))).toBe('full.db');
  });
});
