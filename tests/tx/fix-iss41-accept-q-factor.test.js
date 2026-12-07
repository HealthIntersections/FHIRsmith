/**
 * Regression test for ISS-41:
 * RFC 9110 §12.5.1 Accept header q= quality-factor negotiation on TX endpoints.
 * Ensures higher q= weights win (e.g., JSON q=0.9 beats XML q=0.5), q=0 excludes
 * media types, specificity tie-breaking works, standard browser Accept headers
 * still return HTML, and _format query parameters override Accept.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const { negotiateFormat } = require('../../tx/library/accept');
const { acceptsHtml } = require('../../tx/tx-html');

const LIBRARY = path.join(__dirname, 'fixtures', 'test-library.yaml');

const makeReq = (accept, query = {}) => ({ headers: accept !== undefined ? { accept } : {}, query });

describe('ISS-41: negotiateFormat RFC 9110 q-factor unit tests', () => {
  test('higher q= weight selects JSON over XML', () => {
    expect(negotiateFormat(makeReq('application/fhir+json;q=0.9, application/fhir+xml;q=0.5')))
      .toEqual({ kind: 'json', mime: 'application/fhir+json' });
  });

  test('higher q= weight selects XML over JSON', () => {
    expect(negotiateFormat(makeReq('application/fhir+xml;q=0.9, application/fhir+json;q=0.5')))
      .toEqual({ kind: 'xml', mime: 'application/fhir+xml' });
  });

  test('q=0 explicitly excludes XML even when paired with lower-q JSON or wildcard', () => {
    expect(negotiateFormat(makeReq('application/fhir+xml;q=0, application/fhir+json;q=0.5')))
      .toEqual({ kind: 'json', mime: 'application/fhir+json' });
    expect(negotiateFormat(makeReq('application/fhir+xml;q=0, */*;q=0.8')))
      .toEqual({ kind: 'json', mime: 'application/fhir+json' });
  });

  test('unweighted XML types return XML', () => {
    expect(negotiateFormat(makeReq('application/fhir+xml')))
      .toEqual({ kind: 'xml', mime: 'application/fhir+xml' });
    expect(negotiateFormat(makeReq('application/xml+fhir')))
      .toEqual({ kind: 'xml', mime: 'application/xml+fhir' });
    expect(negotiateFormat(makeReq('application/xml')))
      .toEqual({ kind: 'xml', mime: 'application/xml' });
    expect(negotiateFormat(makeReq('text/xml')))
      .toEqual({ kind: 'xml', mime: 'application/fhir+xml' });
  });

  test('standard browser Accept header still selects HTML', () => {
    const req = makeReq('text/html, application/xhtml+xml, application/xml;q=0.9, */*;q=0.8');
    expect(negotiateFormat(req)).toEqual({ kind: 'html', mime: 'text/html' });
    expect(acceptsHtml(req)).toBe(true);
  });

  test('wildcard */* defaults to FHIR JSON (not HTML or XML)', () => {
    expect(negotiateFormat(makeReq('*/*'))).toEqual({ kind: 'json', mime: 'application/fhir+json' });
    expect(acceptsHtml(makeReq('*/*'))).toBe(false);
  });

  test('specificity breaks ties when q= is equal', () => {
    expect(negotiateFormat(makeReq('*/*, application/fhir+xml')))
      .toEqual({ kind: 'xml', mime: 'application/fhir+xml' });
  });

  test('_format overrides Accept header', () => {
    expect(negotiateFormat(makeReq('application/fhir+json;q=1.0', { _format: 'xml' })))
      .toEqual({ kind: 'xml', mime: 'application/fhir+xml' });
    expect(negotiateFormat(makeReq('application/fhir+xml;q=1.0', { _format: 'json' })))
      .toEqual({ kind: 'json', mime: 'application/fhir+json' });
    expect(negotiateFormat(makeReq('text/html', { _format: 'xml' })))
      .toEqual({ kind: 'xml', mime: 'application/fhir+xml' });
    expect(acceptsHtml(makeReq('text/html', { _format: 'yaml' }))).toBe(false);
  });
});

describe('ISS-41: HTTP Accept q-factor negotiation on /tx/r3/ValueSet/$expand', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: LIBRARY,
      endpoints: [{ path: '/tx/r3', fhirVersion: '3.0', context: null }]
    }, app);
  }, 120000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  const expandUrl = '/tx/r3/ValueSet/$expand?url=http%3A%2F%2Fhl7.org%2Ffhir%2FValueSet%2Fadministrative-gender';

  test('Accept: application/fhir+json;q=0.9, application/fhir+xml;q=0.5 returns JSON', async () => {
    const res = await request(app)
      .get(expandUrl)
      .set('Accept', 'application/fhir+json;q=0.9, application/fhir+xml;q=0.5');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/fhir\+json/);
    expect(res.body.resourceType).toBe('ValueSet');
  });

  test('Accept: application/fhir+xml;q=0.9, application/fhir+json;q=0.5 returns XML', async () => {
    const res = await request(app)
      .get(expandUrl)
      .set('Accept', 'application/fhir+xml;q=0.9, application/fhir+json;q=0.5');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/fhir\+xml/);
    expect(res.text).toContain('<ValueSet');
  });

  test('Accept: application/fhir+xml;q=0, application/fhir+json;q=0.5 returns JSON', async () => {
    const res = await request(app)
      .get(expandUrl)
      .set('Accept', 'application/fhir+xml;q=0, application/fhir+json;q=0.5');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/fhir\+json/);
    expect(res.body.resourceType).toBe('ValueSet');
  });

  test('Accept: application/fhir+xml returns XML', async () => {
    const res = await request(app)
      .get(expandUrl)
      .set('Accept', 'application/fhir+xml');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/fhir\+xml/);
    expect(res.text).toContain('<ValueSet');
  });

  test('standard browser Accept header returns HTML', async () => {
    const res = await request(app)
      .get(expandUrl)
      .set('Accept', 'text/html, application/xhtml+xml, application/xml;q=0.9, */*;q=0.8');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('<html');
  });

  test('_format=xml still overrides Accept: application/fhir+json', async () => {
    const res = await request(app)
      .get(expandUrl + '&_format=xml')
      .set('Accept', 'application/fhir+json');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/fhir\+xml/);
    expect(res.text).toContain('<ValueSet');
  });
});
