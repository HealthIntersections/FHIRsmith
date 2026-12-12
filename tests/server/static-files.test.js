const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');
const { staticFiles, staticMaxAge, DEFAULT_MAX_AGE_SECONDS } = require('../../library/server/static-files');

// tx.fhir.org, 2026-12: with express's max-age=0, static files were 15% of the requests and half
// the bytes sent. Browsers keep them server.staticMaxAge seconds
describe('static files', () => {
  let dir;
  let override;

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-static-'));
    override = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-webbase-'));
    fs.writeFileSync(path.join(dir, 'site.css'), 'body {}');
    fs.writeFileSync(path.join(dir, 'own.js'), 'own');
    fs.writeFileSync(path.join(override, 'site.css'), 'body { color: red }');
    fs.mkdirSync(path.join(override, 'sub'));
  });

  afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.rmSync(override, { recursive: true, force: true });
  });

  const app = (...args) => {
    const a = express();
    a.use(staticFiles(...args));
    a.get('/api', (req, res) => res.json({ ok: true }));
    return a;
  };

  test.each([
    [undefined, 'public, max-age=3600'],
    [86400, 'public, max-age=86400'],
    [0, 'public, max-age=0']
  ])('max age %s', async (maxAge, header) => {
    const res = await request(app(dir, null, maxAge)).get('/site.css').expect(200);
    expect(res.headers['cache-control']).toBe(header);
    expect(res.text).toBe('body {}');
  });

  test('a file in webBase comes first, with the same max age; the rest are the server\'s', async () => {
    const a = app(dir, override, 600);
    const res = await request(a).get('/site.css').expect(200);
    expect(res.text).toBe('body { color: red }');
    expect(res.headers['cache-control']).toBe('public, max-age=600');
    const own = await request(a).get('/own.js').expect(200);
    expect(own.text).toBe('own');
    expect(own.headers['cache-control']).toBe('public, max-age=600');
    // a directory, a path outside it, and anything not a file go on to the rest of the server
    await request(a).get('/sub').expect(404);
    await request(a).get('/../../etc/passwd').expect(404);
    const api = await request(a).get('/api').expect(200);
    expect(api.headers['cache-control']).toBeUndefined();
  });

  test.each([
    [undefined, DEFAULT_MAX_AGE_SECONDS],
    [{}, DEFAULT_MAX_AGE_SECONDS],
    [{ staticMaxAge: 0 }, 0],
    [{ staticMaxAge: 86400 }, 86400],
    [{ staticMaxAge: -1 }, DEFAULT_MAX_AGE_SECONDS],
    [{ staticMaxAge: '600' }, DEFAULT_MAX_AGE_SECONDS]
  ])('server.staticMaxAge %j is %s', (server, expected) => {
    expect(staticMaxAge(server)).toBe(expected);
  });
});
