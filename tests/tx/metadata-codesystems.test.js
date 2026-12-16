// Which code systems TerminologyCapabilities lists. Listing a code system (version) says this
// server supports it - $validate-code works on it - and that's how the tx ecosystem reads it,
// whatever content is reported. So CodeSystem resources are listed only when their content is
// complete or fragment: not-present stubs, examples and supplements aren't. Code systems with a
// native provider (factory) are always listed

const path = require('path');
const express = require('express');
const { MetadataHandler } = require('../../tx/workers/metadata');
const { CodeSystemMap } = require('../../tx/provider');
const TXModule = require('../../tx/tx');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');

function cs(url, version, content, extra = {}) {
  return { url, version, content, jsonObj: { url, version, content, ...extra } };
}

function factory(url, version) {
  return { system: () => url, version: () => version, content: () => 'complete' };
}

function provider(codeSystems, factories = []) {
  return {
    codeSystems: new Map(codeSystems.map(c => [c.url + '|' + c.version, c])),
    codeSystemFactories: new Map(factories.map(f => [f.system() + '|' + f.version(), f]))
  };
}

describe('TerminologyCapabilities code system list', () => {
  const handler = new MetadataHandler({});
  const list = async (p) => (await handler.buildCodeSystemEntries(p)) || [];

  test('complete and fragment code systems are listed, with their content', async () => {
    const entries = await list(provider([
      cs('http://example.org/complete', '1', 'complete'),
      cs('http://example.org/fragment', '1', 'fragment')
    ]));
    expect(entries.map(e => [e.uri, e.content])).toEqual([
      ['http://example.org/complete', 'complete'],
      ['http://example.org/fragment', 'fragment']
    ]);
  });

  test('not-present, example and supplement code systems are not listed', async () => {
    const entries = await list(provider([
      cs('http://example.org/stub', '1', 'not-present'),
      cs('http://example.org/example', '1', 'example'),
      cs('http://example.org/supplement', '1', 'supplement', { supplements: 'http://example.org/complete' }),
      cs('http://example.org/none', '1', undefined)
    ]));
    expect(entries).toEqual([]);
  });

  test('a stub for a code system with a native provider: the provider\'s version is listed, not the stub\'s', async () => {
    const entries = await list(provider(
      [cs('http://snomed.info/sct', 'http://snomed.info/sct/900000000000207008/version/20200131', 'not-present')],
      [factory('http://snomed.info/sct', 'http://snomed.info/sct/900000000000207008/version/20260501')]
    ));
    expect(entries).toHaveLength(1);
    expect(entries[0].uri).toBe('http://snomed.info/sct');
    expect(entries[0].content).toBe('complete');
    expect(entries[0].version.map(v => v.code)).toEqual(['http://snomed.info/sct/900000000000207008/version/20260501']);
  });

  test('versions are listed only if they are supported, and content is the best of them', async () => {
    const entries = await list(provider([
      cs('http://example.org/multi', '1', 'fragment'),
      cs('http://example.org/multi', '2', 'not-present'),
      cs('http://example.org/multi', '3', 'complete'),
      cs('http://example.org/multi', '4', 'fragment')
    ]));
    expect(entries).toHaveLength(1);
    expect(entries[0].version.map(v => v.code)).toEqual(['1', '3', '4']);
    expect(entries[0].content).toBe('complete');
  });
});

describe('MetadataHandler per-endpoint caching and server hostName', () => {
  test('uses server publicHost + endpoint path regardless of client Host header or legacy baseUrl/host, with one entry per endpoint and revision invalidation', async () => {
    const handler = new MetadataHandler({
      publicHost: 'tx.example.org',
      baseUrl: 'https://legacy.example/ignored',
      host: 'legacy-host.example',
      serverVersion: '1.2.3',
      txVersion: '1.0'
    });
    const codeSystems = new CodeSystemMap();
    const cs1 = { url: 'http://example.org/cs1', version: '1', content: 'complete', jsonObj: { id: 'cs1', url: 'http://example.org/cs1', version: '1', content: 'complete' } };
    codeSystems.set(cs1.url, cs1);
    const prov = { codeSystems, codeSystemFactories: new Map() };
    const epR5 = { path: '/r5', fhirVersion: '5.0' };
    const epR4 = { path: '/r4', fhirVersion: '4.0' };

    const callMeta = async (endpoint, hostHeader, mode) => {
      let body;
      const req = {
        query: mode ? { mode } : {},
        protocol: 'http',
        get: (h) => (h.toLowerCase() === 'host' ? hostHeader : undefined),
        txEndpoint: endpoint,
        txProvider: prov
      };
      const res = { json: (obj) => { body = obj; return res; } };
      await handler.handle(req, res);
      return { body, entry: req.txImmutableMetadataEntry };
    };

    // CapabilityStatement: client Host header is ignored; one frozen entry per endpoint
    const c1 = await callMeta(epR5, 'attacker-a.example', undefined);
    const c2 = await callMeta(epR5, 'attacker-b.example', undefined);
    const cR4 = await callMeta(epR4, 'attacker-c.example', undefined);
    expect(c2.body).toBe(c1.body);
    expect(c2.entry).toBe(c1.entry);
    expect(c1.body.implementation.url).toBe('https://tx.example.org/r5');
    expect(c1.body.url).toBe('https://tx.example.org/r5/CapabilityStatement/tx');
    expect(cR4.body.implementation.url).toBe('https://tx.example.org/r4');
    expect(handler._capabilityCache.size).toBe(2);

    // TerminologyCapabilities: one entry per endpoint, invalidates on CodeSystemMap revision
    const spy = jest.spyOn(handler, 'buildCodeSystemEntries');
    try {
      const t1 = await callMeta(epR5, 'attacker-a.example', 'terminology');
      const t2 = await callMeta(epR5, 'attacker-b.example', 'terminology');
      expect(t2.body).toBe(t1.body);
      expect(t1.body.url).toBe('https://tx.example.org/r5/TerminologyCapabilities/tx');
      expect(t1.body.codeSystem.map(e => e.uri)).toEqual(['http://example.org/cs1']);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(handler._terminologyCache.size).toBe(1);

      const cs2 = { url: 'http://example.org/cs2', version: '1', content: 'complete', jsonObj: { id: 'cs2', url: 'http://example.org/cs2', version: '1', content: 'complete' } };
      codeSystems.set(cs2.url, cs2);
      const t3 = await callMeta(epR5, 'attacker-a.example', 'terminology');
      expect(t3.body).not.toBe(t1.body);
      expect(t3.body.codeSystem.map(e => e.uri)).toEqual(['http://example.org/cs1', 'http://example.org/cs2']);
      expect(spy).toHaveBeenCalledTimes(2);
      // Replaced in place: still one entry for /r5
      expect(handler._terminologyCache.size).toBe(1);
    } finally {
      spy.mockRestore();
    }
  });

  test('HTTP /tx/r5/metadata serves frozen Buffers with ETag and 304 Not Modified for JSON, XML, and HEAD', async () => {
    const app = await getTestApp();
    try {
      const mh = getTxModule().metadataHandler;

      // JSON CapabilityStatement: ETag + 304 + ignores client Host header
      const r1 = await request(app).get('/tx/r5/metadata').set('Accept', 'application/fhir+json').set('Host', 'spoof-1.example');
      const r2 = await request(app).get('/tx/r5/metadata').set('Accept', 'application/fhir+json').set('Host', 'spoof-2.example');
      expect(r1.status).toBe(200);
      expect(r2.status).toBe(200);
      expect(r2.text).toBe(r1.text);
      expect(r1.body.implementation.url).toBe('https://localhost/tx/r5');
      expect(r1.headers.etag).toMatch(/^W\/"\d+-[A-Za-z0-9_-]+"$/);
      expect(r2.headers.etag).toBe(r1.headers.etag);

      const r304 = await request(app)
        .get('/tx/r5/metadata')
        .set('Accept', 'application/fhir+json')
        .set('If-None-Match', r1.headers.etag);
      expect(r304.status).toBe(304);
      expect(r304.text).toBe('');

      // HEAD returns 200 with matching ETag and Content-Length, and 304 on If-None-Match
      const head200 = await request(app).head('/tx/r5/metadata').set('Accept', 'application/fhir+json');
      expect(head200.status).toBe(200);
      expect(head200.headers.etag).toBe(r1.headers.etag);
      expect(Number(head200.headers['content-length'])).toBe(Buffer.byteLength(r1.text, 'utf8'));

      const head304 = await request(app)
        .head('/tx/r5/metadata')
        .set('Accept', 'application/fhir+json')
        .set('If-None-Match', r1.headers.etag);
      expect(head304.status).toBe(304);

      // TerminologyCapabilities JSON + ETag + 304
      const t1 = await request(app).get('/tx/r5/metadata?mode=terminology').set('Accept', 'application/fhir+json');
      expect(t1.status).toBe(200);
      expect(t1.body.resourceType).toBe('TerminologyCapabilities');
      expect(t1.body.url).toBe('https://localhost/tx/r5/TerminologyCapabilities/tx');
      expect(t1.headers.etag).toMatch(/^W\/"\d+-[A-Za-z0-9_-]+"$/);
      expect(t1.headers.etag).not.toBe(r1.headers.etag);

      const t304 = await request(app)
        .get('/tx/r5/metadata?mode=terminology')
        .set('Accept', 'application/fhir+json')
        .set('If-None-Match', t1.headers.etag);
      expect(t304.status).toBe(304);

      // XML CapabilityStatement + ETag + 304
      const x1 = await request(app).get('/tx/r5/metadata').set('Accept', 'application/fhir+xml');
      const x2 = await request(app).get('/tx/r5/metadata').set('Accept', 'application/fhir+xml');
      expect(x1.status).toBe(200);
      expect(x2.text).toBe(x1.text);
      expect(x1.text).toContain('<CapabilityStatement');
      expect(x1.headers.etag).toMatch(/^W\/"\d+-[A-Za-z0-9_-]+"$/);
      expect(x1.headers.etag).not.toBe(r1.headers.etag);

      const x304 = await request(app)
        .get('/tx/r5/metadata')
        .set('Accept', 'application/fhir+xml')
        .set('If-None-Match', x1.headers.etag);
      expect(x304.status).toBe(304);

      // Still only 1 CapabilityStatement and 1 TerminologyCapabilities cached for /tx/r5
      expect(mh._capabilityCache.size).toBe(1);
      expect(mh._terminologyCache.size).toBe(1);
    } finally {
      await shutdownTestApp();
    }
  }, 60000);

  test('TXModule uses server hostName (publicHost) + endpoint path and ignores modules.tx.baseUrl and modules.tx.host', async () => {
    const app = express();
    const txModule = new TXModule();
    try {
      await txModule.initialize({
        librarySource: path.join(__dirname, 'fixtures', 'test-library.yaml'),
        baseUrl: 'https://legacy.example/ignored',
        host: 'legacy-host.example',
        endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }]
      }, app, { hostName: 'tx.example.org' });

      const csRes = await request(app)
        .get('/tx/r5/metadata')
        .set('Accept', 'application/fhir+json')
        .set('Host', 'spoof.example');
      expect(csRes.status).toBe(200);
      expect(csRes.body.implementation.url).toBe('https://tx.example.org/tx/r5');
      expect(csRes.body.url).toBe('https://tx.example.org/tx/r5/CapabilityStatement/tx');

      const tcRes = await request(app)
        .get('/tx/r5/metadata?mode=terminology')
        .set('Accept', 'application/fhir+json')
        .set('Host', 'spoof.example');
      expect(tcRes.status).toBe(200);
      expect(tcRes.body.url).toBe('https://tx.example.org/tx/r5/TerminologyCapabilities/tx');
    } finally {
      await txModule.shutdown();
    }
  }, 60000);
});
