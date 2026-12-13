// The mappings module's upload limit (modules.mappings.maxUploadMB): an upload over it gets a 413
// and leaves no file; a package file over it is skipped

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const express = require('express');
const tar = require('tar');
const MappingsModule = require('../../mappings/mappings');
const { unpack, readPackage } = require('../../mappings/packages');

let tmp;
beforeEach(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mappings-upload-'));
});
afterEach(() => {
  fs.rmSync(tmp, { recursive: true, force: true });
});

/** a server whose /upload is the module's upload handler, with maxUpload bytes */
async function server(maxUpload) {
  const submitted = [];
  const module = {
    uploadsDir: tmp,
    maxUpload,
    uploadLimitMessage: MappingsModule.prototype.uploadLimitMessage,
    tasks: { submit: async (type, title, params) => {
      submitted.push(params);
      return 7;
    } }
  };
  const app = express();
  app.post('/upload', (req, res, next) => {
    req.user = { id: 1, login: 'u' };
    MappingsModule.prototype.upload.call(module, req, res).catch(next);
  });
  const s = await new Promise(resolve => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });
  return { s, port: s.address().port, submitted };
}

/** POST a body (chunked when no length is given) and the response's status and JSON */
function post(port, body, { length = true } = {}) {
  return new Promise((resolve, reject) => {
    const headers = { 'Content-Type': 'application/octet-stream' };
    if (length) {
      headers['Content-Length'] = body.length;
    }
    const req = http.request({ host: '127.0.0.1', port, path: '/upload', method: 'POST', headers }, (res) => {
      let text = '';
      res.on('data', c => {
        text += c;
      });
      res.on('end', () => resolve({ status: res.statusCode, json: JSON.parse(text) }));
    });
    req.on('error', reject);
    // in chunks, so the limit is met part way through
    for (let i = 0; i < body.length; i += 1024) {
      req.write(body.subarray(i, i + 1024));
    }
    req.end();
  });
}

describe('mappings: upload limit', () => {
  test('the setting, in bytes (not a usable number: the default)', () => {
    expect(MappingsModule.maxUploadBytes(undefined)).toBe(256 * 1024 * 1024);
    expect(MappingsModule.maxUploadBytes(10)).toBe(10 * 1024 * 1024);
    expect(MappingsModule.maxUploadBytes(0)).toBe(256 * 1024 * 1024);
    expect(MappingsModule.maxUploadBytes('x')).toBe(256 * 1024 * 1024);
  });

  test('an upload within the limit is kept for the task', async () => {
    const { s, port, submitted } = await server(10000);
    try {
      const r = await post(port, Buffer.alloc(5000, 'a'));
      expect(r.status).toBe(202);
      expect(submitted.length).toBe(1);
      expect(fs.statSync(path.join(tmp, submitted[0].file)).size).toBe(5000);
    } finally {
      s.close();
    }
  });

  test('an upload over the limit gets a 413 and leaves no file, said up front or not', async () => {
    const { s, port, submitted } = await server(10000);
    try {
      for (const length of [true, false]) {
        const r = await post(port, Buffer.alloc(50000, 'a'), { length });
        expect(r.status).toBe(413);
        expect(r.json.message).toMatch(/too big/);
      }
      expect(submitted).toEqual([]);
      expect(fs.readdirSync(tmp)).toEqual([]);
    } finally {
      s.close();
    }
  });

  test('a package file over the limit is skipped', async () => {
    const src = path.join(tmp, 'src');
    fs.mkdirSync(path.join(src, 'package'), { recursive: true });
    const write = (name, json) => fs.writeFileSync(path.join(src, 'package', name), JSON.stringify(json));
    write('package.json', { name: 'example.terms', version: '1.0.0', fhirVersions: ['4.0.1'] });
    write('CodeSystem-small.json', { resourceType: 'CodeSystem', url: 'http://x/small' });
    write('CodeSystem-big.json', { resourceType: 'CodeSystem', url: 'http://x/big', description: 'x'.repeat(5000) });
    const file = path.join(tmp, 'p.tgz');
    await tar.create({ gzip: true, cwd: src, file }, ['package']);
    await unpack(fs.readFileSync(file), path.join(tmp, 'out'));

    // without an index, the big file isn't read to find its type
    const pkg = await readPackage(path.join(tmp, 'out'), { maxFile: 2000 });
    expect(pkg.codeSystems).toEqual(['CodeSystem-small.json']);
    await expect(pkg.load('CodeSystem-big.json')).rejects.toThrow(/too big/);
    expect((await readPackage(path.join(tmp, 'out'))).codeSystems).toEqual(['CodeSystem-big.json', 'CodeSystem-small.json']);
  });
});
