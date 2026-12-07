// uncachedMaxBodyMB: a request to a tx endpoint with no client side cache (no X-Cache-Id header)
// may send only so much (tx.fhir.org, 2026-11: old clients sending the same 12 MB value set every
// two seconds). Refused by its Content-Length before the body is read (library/server/pre-body),
// or, sent without one, once it is read and before it is parsed.

const express = require('express');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { preBodyMiddleware } = require('../../library/server/pre-body');
const TXModule = require('../../tx/tx');

const VALIDATE = '/tx/r5/ValueSet/$validate-code';
const MESSAGE_ID = 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id';

// a $validate-code of about size bytes (the padding is a long display)
function body(size) {
  const p = { resourceType: 'Parameters', parameter: [
    { name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
    { name: 'coding', valueCoding: { system: 'http://hl7.org/fhir/administrative-gender', code: 'male', display: '' } }
  ] };
  const text = JSON.stringify(p);
  p.parameter[1].valueCoding.display = 'x'.repeat(Math.max(0, size - text.length));
  return JSON.stringify(p);
}

describe('uncachedMaxBodyBytes', () => {
  test('MB from the setting; 10 MB by default; 0 = no limit; nonsense = the default', () => {
    expect(TXModule.uncachedMaxBodyBytes({})).toBe(10 * 1024 * 1024);
    expect(TXModule.uncachedMaxBodyBytes({ uncachedMaxBodyMB: 2.5 })).toBe(2.5 * 1024 * 1024);
    expect(TXModule.uncachedMaxBodyBytes({ uncachedMaxBodyMB: 0 })).toBe(Infinity);
    expect(TXModule.uncachedMaxBodyBytes({ uncachedMaxBodyMB: -1 })).toBe(10 * 1024 * 1024);
    expect(TXModule.uncachedMaxBodyBytes({ uncachedMaxBodyMB: 'big' })).toBe(10 * 1024 * 1024);
  });
});

describe('a body from a request with no client side cache', () => {
  let tx;
  let saved;
  let reached; // whether a request got past the checks into the tx router
  // as server.js: the checks, then the body parsers, then the module
  let app;
  // without the checks: the body is read (FHIR JSON as a Buffer, as server.js does) and measured
  let readFirst;

  beforeAll(async () => {
    const txApp = await getTestApp();
    tx = getTxModule();
    const count = (req, res, next) => {
      reached = true;
      next();
    };
    app = express();
    app.use(preBodyMiddleware());
    app.use(express.raw({ type: 'application/fhir+json', limit: '50mb' }));
    app.use(count);
    app.use(txApp);
    readFirst = express();
    readFirst.use(express.raw({ type: 'application/fhir+json', limit: '50mb' }));
    readFirst.use(count);
    readFirst.use(txApp);
  });

  beforeEach(() => {
    saved = tx.uncachedMaxBody;
    tx.uncachedMaxBody = 2000;
    reached = false;
  });

  afterEach(() => {
    tx.uncachedMaxBody = saved;
  });

  afterAll(async () => {
    await shutdownTestApp();
  });

  const post = (a, text, headers = {}) => {
    let r = request(a).post(VALIDATE).set('Accept', 'application/fhir+json').set('Content-Type', 'application/fhir+json');
    for (const [k, v] of Object.entries(headers)) {
      r = r.set(k, v);
    }
    return r.send(text);
  };

  test('bigger than the limit, with no X-Cache-Id: 413 too-costly, before the body is read', async () => {
    const res = await post(app, body(3000));
    expect(res.status).toBe(413);
    expect(reached).toBe(false);
    const oo = JSON.parse(res.text);
    expect(oo.resourceType).toBe('OperationOutcome');
    expect(oo.issue[0].code).toBe('too-costly');
    expect(oo.issue[0].extension).toEqual([{ url: MESSAGE_ID, valueString: 'UPLOAD_NEEDS_CACHE' }]);
    expect(oo.issue[0].details.text).toMatch(/^This request sends 0 MB with no client side cache \(no X-Cache-Id header\): without one, a request may send at most 0 MB \(uncachedMaxBodyMB\)/);
  });

  test('within the limit, or with a cache: goes on', async () => {
    expect((await post(app, body(1500))).status).toBe(200);
    const start = await request(app).post('/tx/r5/$cache-control?mode=start')
      .set('Accept', 'application/json').set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [] });
    const cid = start.body.parameter.find(p => p.name === 'cache-id').valueId;
    expect((await post(app, body(3000), { 'X-Cache-Id': cid })).status).toBe(200);
  });

  test('for a cache this process doesn\'t have: 404 cache-id-unknown, saying which, before the body is read', async () => {
    tx.uncachedMaxBody = Infinity;
    const res = await post(app, body(3000), { 'X-Cache-Id': 'never-issued-here' });
    expect(res.status).toBe(404);
    expect(reached).toBe(false);
    const oo = JSON.parse(res.text);
    expect(oo.issue[0].code).toBe('not-found');
    expect(oo.issue[0].details.coding).toEqual([{ system: 'http://hl7.org/fhir/tools/CodeSystem/tx-issue-type', code: 'cache-id-unknown' }]);
    // what the operation itself says, once the body is read
    reached = false;
    const later = await post(readFirst, body(3000), { 'X-Cache-Id': 'never-issued-here' });
    expect(reached).toBe(true);
    expect(later.status).toBe(404);
    expect(oo.issue[0].extension).toEqual(JSON.parse(later.text).issue[0].extension);
    expect(oo.issue[0].details.text).toBe(JSON.parse(later.text).issue[0].details.text);
  });

  test('a cache it has, a GET, $cache-control, $closure and two cache-ids in one header go on to the operation', async () => {
    tx.uncachedMaxBody = Infinity;
    const start = await request(app).post('/tx/r5/$cache-control?mode=start')
      .set('Accept', 'application/json').set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [] });
    const cid = start.body.parameter.find(p => p.name === 'cache-id').valueId;
    expect((await post(app, body(3000), { 'X-Cache-Id': cid })).status).toBe(200);
    reached = false;
    await request(app).get('/tx/r5/metadata').set('Accept', 'application/json').set('X-Cache-Id', 'gone');
    expect(reached).toBe(true);
    reached = false;
    await request(app).post('/tx/r5/$cache-control?mode=end').set('X-Cache-Id', 'gone')
      .set('Accept', 'application/json').set('Content-Type', 'application/json').send({ resourceType: 'Parameters', parameter: [] });
    expect(reached).toBe(true);
    reached = false;
    await request(app).post('/tx/r5/$closure').set('X-Cache-Id', 'gone')
      .set('Accept', 'application/json').set('Content-Type', 'application/json').send({ resourceType: 'Parameters', parameter: [] });
    expect(reached).toBe(true);
    reached = false;
    const two = await post(app, body(300), { 'X-Cache-Id': `${cid}, gone` });
    expect(reached).toBe(true);
    expect(JSON.parse(two.text).issue[0].extension[0].valueString).toBe('CACHE_ID_DUPLICATE');
  });

  test('$cache-control (which starts a cache) and GETs aren\'t limited; nor is anything with no limit', async () => {
    const big = JSON.stringify({ resourceType: 'Parameters', parameter: [{ name: 'note', valueString: 'x'.repeat(3000) }] });
    const start = await request(app).post('/tx/r5/$cache-control?mode=start')
      .set('Accept', 'application/json').set('Content-Type', 'application/fhir+json').send(big);
    expect(start.status).not.toBe(413);
    expect((await request(app).get('/tx/r5/metadata').set('Accept', 'application/json')).status).toBe(200);
    tx.uncachedMaxBody = Infinity;
    expect((await post(app, body(3000))).status).toBe(200);
  });

  // #461: the answer went out and the connection was closed with the body still coming, which
  // reset the connection - behind the cluster launcher, still sending the body on, that was a 502
  // "did not answer (EPIPE)" most of the time. The body is read (and thrown away) instead
  test('refused before the body is read, the body is still taken, so the 413 reaches the client through the launcher', async () => {
    const http = require('http');
    tx.uncachedMaxBody = 1024 * 1024;
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    // in front of it, a launcher as cluster.js's: the request piped on, without its hop-by-hop
    // headers, 502 if the process fails before it answers
    const agent = new http.Agent({ keepAlive: true });
    const launcher = http.createServer((req, res) => {
      const headers = { ...req.headers };
      delete headers.connection;
      const up = http.request({ host: '127.0.0.1', port: server.address().port, method: req.method, path: req.url,
        headers, agent }, (ures) => {
        res.writeHead(ures.statusCode, ures.headers);
        ures.pipe(res);
      });
      up.on('error', (e) => {
        if (!res.headersSent) {
          res.writeHead(502);
          res.end(`did not answer (${e.code})`);
        } else {
          res.destroy();
        }
      });
      req.pipe(up);
    });
    await new Promise((resolve) => launcher.listen(0, '127.0.0.1', resolve));
    const port = launcher.address().port;
    const text = Buffer.from(body(12 * 1024 * 1024));
    const send = (to) => new Promise((resolve) => {
      const r = http.request({ host: '127.0.0.1', port: to, method: 'POST', path: VALIDATE, agent: false,
        headers: { 'Content-Type': 'application/fhir+json', 'Accept': 'application/fhir+json', 'Content-Length': text.length } }, (res) => {
        let b = '';
        res.on('data', (d) => { b += d; });
        res.on('end', () => resolve({ status: res.statusCode, connection: res.headers.connection, text: b }));
      });
      r.on('error', (e) => resolve({ error: e.code }));
      let off = 0;
      const next = () => {
        if (off >= text.length) {
          r.end();
          return;
        }
        const ok = r.write(text.subarray(off, off + 65536));
        off += 65536;
        if (!r.destroyed) {
          if (ok) {
            setImmediate(next);
          } else {
            r.once('drain', next);
          }
        }
      };
      next();
    });
    try {
      for (let i = 0; i < 10; i++) {
        // through the launcher, and straight to the process with Connection: close
        const res = await send(i % 2 === 0 ? port : server.address().port);
        expect(res.error).toBeUndefined();
        expect(`${res.status} ${res.status === 413 ? '' : res.text}`).toBe('413 ');
        expect(JSON.parse(res.text).issue[0].extension[0].valueString).toBe('UPLOAD_NEEDS_CACHE');
      }
      expect(reached).toBe(false);
    } finally {
      agent.destroy();
      await new Promise((resolve) => launcher.close(resolve));
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('a body that came without a Content-Length is measured once read, before it is parsed', async () => {
    // (here the checks before the body don't run, as for a chunked body they can't tell)
    const res = await post(readFirst, body(3000));
    expect(res.status).toBe(413);
    expect(reached).toBe(true);
    expect(JSON.parse(res.text).issue[0].extension[0].valueString).toBe('UPLOAD_NEEDS_CACHE');
    expect((await post(readFirst, body(1500))).status).toBe(200);
  });
});
