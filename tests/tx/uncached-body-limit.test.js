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

  test('$cache-control (which starts a cache) and GETs aren\'t limited; nor is anything with no limit', async () => {
    const big = JSON.stringify({ resourceType: 'Parameters', parameter: [{ name: 'note', valueString: 'x'.repeat(3000) }] });
    const start = await request(app).post('/tx/r5/$cache-control?mode=start')
      .set('Accept', 'application/json').set('Content-Type', 'application/fhir+json').send(big);
    expect(start.status).not.toBe(413);
    expect((await request(app).get('/tx/r5/metadata').set('Accept', 'application/json')).status).toBe(200);
    tx.uncachedMaxBody = Infinity;
    expect((await post(app, body(3000))).status).toBe(200);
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
