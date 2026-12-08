/**
 * Regression test for ISS-39:
 * POST /{Type}/_search with FHIR Parameters bodies (XML or JSON) must unpack
 * Parameters.parameter entries into search parameters and emit clean
 * Bundle.link URLs (never resourceType=Parameters&parameter=%5Bobject+Object%5D
 * and never crashing HTTP 500 on undefined req.body).
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const SearchWorker = require('../../tx/workers/search');
const { maxBodyBytes, FHIR_RAW_JSON_TYPES, FHIR_RAW_XML_TYPES } = require('../../library/server/body-limit');

const LIBRARY = path.join(__dirname, 'fixtures', 'test-library.yaml');

describe('ISS-39: POST /{Type}/_search with XML/JSON Parameters bodies', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    const limit = maxBodyBytes({});
    app.use(express.raw({ type: FHIR_RAW_JSON_TYPES, limit }));
    app.use(express.raw({ type: FHIR_RAW_XML_TYPES, limit }));
    app.use(express.json({ limit, verify: (req, res, buf) => {
      req.rawBody = buf;
    } }));
    app.use(express.urlencoded({ extended: true }));

    txModule = new TXModule();
    await txModule.initialize({
      librarySource: LIBRARY,
      endpoints: [
        { path: '/tx/r3', fhirVersion: '3.0', context: null },
        { path: '/tx/r5', fhirVersion: '5.0', context: null }
      ]
    }, app);
  }, 120000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  test('POST /r3/ValueSet/_search with application/fhir+xml <Parameters> applies params and keeps Bundle.link clean', async () => {
    const xml =
      '<Parameters xmlns="http://hl7.org/fhir">' +
        '<parameter><name value="_count"/><valueString value="3"/></parameter>' +
        '<parameter><name value="url"/><valueString value="http://hl7.org/fhir/ValueSet/administrative-gender"/></parameter>' +
      '</Parameters>';

    const res = await request(app)
      .post('/tx/r3/ValueSet/_search')
      .set('Content-Type', 'application/fhir+xml')
      .set('Accept', 'application/fhir+json')
      .send(xml);

    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Bundle');
    expect(res.body.total).toBeGreaterThanOrEqual(1);
    expect(res.body.entry.length).toBeLessThanOrEqual(3);
    expect(res.body.entry.every(e => e.resource.url === 'http://hl7.org/fhir/ValueSet/administrative-gender')).toBe(true);

    const selfLink = (res.body.link || []).find(l => l.relation === 'self');
    expect(selfLink).toBeDefined();
    expect(selfLink.url).toContain('_count=3');
    expect(selfLink.url).toContain('url=http');
    expect(selfLink.url).not.toContain('resourceType=Parameters');
    expect(selfLink.url).not.toContain('object+Object');
  });

  test('POST /r3/ValueSet/_search with application/xml <Parameters> respects _count without HTTP 500', async () => {
    const xml =
      '<Parameters xmlns="http://hl7.org/fhir">' +
        '<parameter><name value="_count"/><valueString value="4"/></parameter>' +
      '</Parameters>';

    const res = await request(app)
      .post('/tx/r3/ValueSet/_search')
      .set('Content-Type', 'application/xml')
      .set('Accept', 'application/fhir+json')
      .send(xml);

    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Bundle');
    expect(res.body.entry.length).toBeLessThanOrEqual(4);

    for (const link of res.body.link || []) {
      expect(link.url).toContain('_count=4');
      expect(link.url).not.toContain('resourceType=Parameters');
      expect(link.url).not.toContain('object+Object');
    }
  });

  test('POST /r5/CodeSystem/_search with application/fhir+json Parameters applies params and keeps Bundle.link clean', async () => {
    const res = await request(app)
      .post('/tx/r5/CodeSystem/_search')
      .set('Content-Type', 'application/fhir+json')
      .set('Accept', 'application/fhir+json')
      .send(JSON.stringify({
        resourceType: 'Parameters',
        parameter: [
          { name: '_count', valueInteger: 2 },
          { name: 'url', valueUri: 'http://hl7.org/fhir/administrative-gender' }
        ]
      }));

    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Bundle');
    expect(res.body.total).toBeGreaterThanOrEqual(1);
    expect(res.body.entry.every(e => e.resource.url === 'http://hl7.org/fhir/administrative-gender')).toBe(true);
    const selfLink = (res.body.link || []).find(l => l.relation === 'self');
    expect(selfLink.url).toContain('_count=2');
    expect(selfLink.url).not.toContain('resourceType=Parameters');
  });

  test('POST /r5/CodeSystem/_search with application/x-www-form-urlencoded still works', async () => {
    const res = await request(app)
      .post('/tx/r5/CodeSystem/_search')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .set('Accept', 'application/fhir+json')
      .send('url=http://hl7.org/fhir/administrative-gender&_count=5');

    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Bundle');
    expect(res.body.total).toBeGreaterThanOrEqual(1);
    expect(res.body.entry.every(e => e.resource.url === 'http://hl7.org/fhir/administrative-gender')).toBe(true);
  });

  test('POST /r5/CodeSystem/_search preserves repeated parameter names in <Parameters> cleanly', async () => {
    const xml =
      '<Parameters xmlns="http://hl7.org/fhir">' +
        '<parameter><name value="status"/><valueString value="active"/></parameter>' +
        '<parameter><name value="status"/><valueString value="draft"/></parameter>' +
        '<parameter><name value="_count"/><valueString value="2"/></parameter>' +
      '</Parameters>';

    const res = await request(app)
      .post('/tx/r5/CodeSystem/_search')
      .set('Content-Type', 'application/fhir+xml')
      .set('Accept', 'application/fhir+json')
      .send(xml);

    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('Bundle');
    const selfLink = (res.body.link || []).find(l => l.relation === 'self');
    expect(selfLink.url).toContain('status=active');
    expect(selfLink.url).toContain('status=draft');
  });

  test('POST /r5/ValueSet/_search rejects non-Parameters resource body with HTTP 400', async () => {
    const res = await request(app)
      .post('/tx/r5/ValueSet/_search')
      .set('Content-Type', 'application/fhir+xml')
      .set('Accept', 'application/fhir+json')
      .send('<ValueSet xmlns="http://hl7.org/fhir"><status value="active"/></ValueSet>');

    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('invalid');
    expect(res.body.issue[0].details.text).toMatch(/Parameters/);
  });

  test.each([
    // search-only parameters: the operation parameters (url, version...) are checked earlier, in tx.js
    ['a Coding', { name: 'status', valueCoding: { system: 'http://example.org', code: 'x' } }],
    ['parts', { name: 'name', part: [{ name: 'x', valueString: 'y' }] }]
  ])('POST /r5/CodeSystem/_search rejects a Parameters parameter with %s (not a primitive) with HTTP 400', async (label, param) => {
    const res = await request(app)
      .post('/tx/r5/CodeSystem/_search')
      .set('Content-Type', 'application/fhir+json')
      .set('Accept', 'application/fhir+json')
      .send(JSON.stringify({ resourceType: 'Parameters', parameter: [param] }));

    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('invalid');
    expect(res.body.issue[0].details.text).toBe(`Search parameter '${param.name}' must have a primitive value`);
  });

  test('extractParams handles undefined req.body safely without throwing', () => {
    const worker = new SearchWorker({}, {}, {}, {}, {});
    expect(worker.extractParams({ method: 'POST', body: undefined, query: {} })).toEqual({});
  });
});
