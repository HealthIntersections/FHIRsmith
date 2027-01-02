const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');
const { staticFiles } = require('../../library/server/static-files');
const { DEFAULT_ROBOTS_TXT, defaultRobotsTxt, configuredSitemaps } = require('../../library/server/robots');
const txHtml = require('../../tx/tx-html');
const { TxHtmlRenderer } = txHtml;
const { Renderer } = require('../../tx/library/renderer');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const TXModule = require('../../tx/tx');

const LIBRARY = path.join(__dirname, '../tx/fixtures/test-library.yaml');

describe('default /robots.txt', () => {
  let staticDir;
  let webBaseDir;

  beforeAll(() => {
    staticDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-robots-static-'));
    webBaseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-robots-webbase-'));
    fs.writeFileSync(path.join(staticDir, 'fhir.css'), 'body {}');
  });

  afterAll(() => {
    fs.rmSync(staticDir, { recursive: true, force: true });
    fs.rmSync(webBaseDir, { recursive: true, force: true });
  });

  test('serves sensible defaults disallowing combinatorial terminology paths while allowing landing pages', async () => {
    const app = express();
    app.use(staticFiles(staticDir, null, 3600));
    app.get('/robots.txt', defaultRobotsTxt(3600));

    const res = await request(app).get('/robots.txt').expect(200);
    expect(res.headers['content-type']).toMatch(/^text\/plain/);
    expect(res.headers['cache-control']).toBe('public, max-age=3600');
    expect(res.text).toBe(DEFAULT_ROBOTS_TXT);
    expect(res.text).toContain('User-agent: *');
    for (const rule of [
      'Disallow: /*/$lookup',
      'Disallow: /*/$expand',
      'Disallow: /*/$validate-code',
      'Disallow: /*/$subsumes',
      'Disallow: /*/$closure',
      'Disallow: /*/$translate',
      'Disallow: /*/$batch-validate-code',
      'Disallow: /*/$compare',
      'Disallow: /*/CodeSystem?',
      'Disallow: /*/ValueSet?',
      'Disallow: /*/ConceptMap?'
    ]) {
      expect(res.text).toContain(rule);
    }
    // Resource pages and landing pages must remain crawlable and indexable
    expect(res.text).not.toContain('Disallow: /*/CodeSystem/');
    expect(res.text).not.toContain('Disallow: /*/ValueSet/');
    expect(res.text).not.toContain('Disallow: /*/ConceptMap/');
    expect(res.text).not.toContain('Disallow: /\n');
    expect(res.text).not.toContain('Disallow: /r4');
    expect(res.text).not.toContain('Disallow: /r5');
  });

  test('names the sitemaps of the enabled modules, at their public address or else the request\'s', async () => {
    const tx = { enabled: true, endpoints: [{ path: '/r4', fhirVersion: '4.0' }, { path: '/r5/', fhirVersion: '5.0' }], view: { enabled: true, baseUrl: 'https://tx.example.org/' } };
    expect(configuredSitemaps({ modules: { tx, xig: { enabled: true } } })).toEqual([
      { path: '/r5/browse/sitemap.xml', baseUrl: 'https://tx.example.org/' }, { path: '/xig/sitemap.xml', baseUrl: '' }]);
    expect(configuredSitemaps({ modules: { tx: { ...tx, view: { enabled: true, endpoint: '/tx/r5' } } } })).toEqual([{ path: '/tx/r5/browse/sitemap.xml', baseUrl: '' }]);
    expect(configuredSitemaps({ modules: { tx: { ...tx, view: { enabled: false } }, xig: { enabled: false } } })).toEqual([]);
    expect(configuredSitemaps({ modules: { tx: { ...tx, enabled: false } } })).toEqual([]);
    expect(configuredSitemaps({})).toEqual([]);

    const app = express();
    app.get('/robots.txt', defaultRobotsTxt(3600, configuredSitemaps({ modules: { tx, xig: { enabled: true } } })));
    const res = await request(app).get('/robots.txt').set('Host', 'npm.example.org').expect(200);
    expect(res.text).toBe(DEFAULT_ROBOTS_TXT + 'Sitemap: https://tx.example.org/r5/browse/sitemap.xml\nSitemap: http://npm.example.org/xig/sitemap.xml\n');
    // (an address that can't go on a line isn't put on one)
    const odd = await request(app).get('/robots.txt').set('Host', 'a b').expect(200);
    expect(odd.text).toBe(DEFAULT_ROBOTS_TXT + 'Sitemap: https://tx.example.org/r5/browse/sitemap.xml\n');
  });

  test('allows an operator-supplied server.webBase/robots.txt to override the default', async () => {
    const custom = 'User-agent: *\nDisallow: /private/\n';
    fs.writeFileSync(path.join(webBaseDir, 'robots.txt'), custom);
    const app = express();
    app.use(staticFiles(staticDir, webBaseDir, 1800));
    app.get('/robots.txt', defaultRobotsTxt(1800));

    const res = await request(app).get('/robots.txt').expect(200);
    expect(res.text).toBe(custom);
  });
});

describe('terminology HTML crawler directives', () => {
  let opContext;

  beforeAll(async () => {
    txHtml.loadTemplate();
    opContext = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
  });

  test('renderPage includes robots meta when noindex is true and omits it for landing pages', () => {
    const renderer = new TxHtmlRenderer(null, null, null, null, '/r5');
    const endpoint = { path: '/r5', fhirVersion: '5.0.0' };

    const landing = renderer.renderPage('Server Home', '<p>Home</p>', endpoint, Date.now());
    expect(landing).not.toContain('<meta name="robots"');

    const opPage = renderer.renderPage('Parameters', '<p>Lookup</p>', endpoint, Date.now(), { noindex: true });
    expect(opPage).toContain('<meta name="robots" content="noindex, nofollow"/>');
  });

  test('adds rel="nofollow" to terminology graph links in tx-html and expansion renderer', async () => {
    const SCT = 'http://snomed.info/sct';
    const linkResolver = {
      resolveURL: async () => null,
      codeChecker: async () => async () => 'Disease',
      lookupLink: (system, version, code) => '/r5/CodeSystem/$lookup?system='
        + encodeURIComponent(system) + '&code=' + encodeURIComponent(code)
    };
    const html = new TxHtmlRenderer({ linkResolver, opContext }, null, null, null, '/r5');

    const lookupHtml = await html.renderParameters({
      resourceType: 'Parameters',
      parameter: [
        { name: 'system', valueUri: SCT },
        { name: 'code', valueCode: '40541001' },
        { name: 'property', part: [{ name: 'code', valueCode: 'parent' }, { name: 'value', valueCode: '64572001' }] },
        { name: 'designation', part: [{ name: 'use', valueCoding: { system: SCT, code: '900000000000003001', display: 'FSN' } }, { name: 'value', valueString: 'x' }] }
      ]
    });
    expect(lookupHtml).toMatch(/<a href="[^"]*code=64572001" rel="nofollow"/);
    expect(lookupHtml).toMatch(/<a href="[^"]*code=900000000000003001" rel="nofollow"/);

    const searchHtml = await html.renderSearchTable({
      resourceType: 'Bundle',
      type: 'searchset',
      total: 2,
      link: [
        { relation: 'self', url: '/r5/CodeSystem?_count=1' },
        { relation: 'next', url: '/r5/CodeSystem?_count=1&_offset=1' }
      ],
      entry: [{ resource: { resourceType: 'CodeSystem', id: 'cs-1', url: 'http://example.org/cs-1' } }]
    }, ['id', 'url'], { baseUrl: '/r5', query: {} });
    expect(searchHtml).toContain('<a href="/r5/CodeSystem/cs-1" rel="nofollow">cs-1</a>');
    expect(searchHtml).toContain('class="page-link" rel="nofollow" href="/r5/CodeSystem?_count=1&amp;_offset=1"');

    const choicesHtml = html.renderIdChoices('CodeSystem', 'dup', [
      { id: 'pkg-dup', url: 'http://example.org/cs', version: '1.0', title: 'Dup', source: 'pkg' }
    ]);
    expect(choicesHtml).toContain('<a href="pkg-dup" rel="nofollow">pkg-dup</a>');

    const expansionHtml = await new Renderer(opContext, linkResolver).renderVSExpansion({
      resourceType: 'ValueSet',
      url: 'http://example.org/vs',
      status: 'active',
      expansion: {
        contains: [{ system: SCT, code: '40541001', display: 'Acute pulmonary oedema' }]
      }
    }, false);
    expect(expansionHtml).toMatch(/<a[^>]+href="[^"]*code=40541001"[^>]+rel="nofollow"/);
  });
});

describe('TX HTTP X-Robots-Tag and robots meta', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: LIBRARY,
      endpoints: [{ path: '/r5', fhirVersion: '5.0', context: null }]
    }, app);
  }, 120000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  test('emits X-Robots-Tag and robots meta on HTML operations and searches, but not on resource reads, JSON API, or landing page', async () => {
    const htmlLookup = await request(app)
      .get('/r5/CodeSystem/$lookup?system=http://hl7.org/fhir/administrative-gender&code=female')
      .set('Accept', 'text/html')
      .expect(200);
    expect(htmlLookup.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(htmlLookup.text).toContain('<meta name="robots" content="noindex, nofollow"/>');

    const htmlSearch = await request(app)
      .get('/r5/CodeSystem?url=http://hl7.org/fhir/administrative-gender')
      .set('Accept', 'text/html')
      .expect(200);
    expect(htmlSearch.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(htmlSearch.text).toContain('<meta name="robots" content="noindex, nofollow"/>');

    // Find a real CodeSystem and ValueSet ID from the test library and verify resource reads stay indexable
    const csBundle = await request(app)
      .get('/r5/CodeSystem?url=http://hl7.org/fhir/administrative-gender')
      .set('Accept', 'application/fhir+json')
      .expect(200);
    const csId = csBundle.body.entry[0].resource.id;
    expect(csId).toBeTruthy();

    const htmlResourceRead = await request(app)
      .get(`/r5/CodeSystem/${encodeURIComponent(csId)}`)
      .set('Accept', 'text/html')
      .expect(200);
    expect(htmlResourceRead.headers['x-robots-tag']).toBeUndefined();
    expect(htmlResourceRead.text).not.toContain('<meta name="robots"');

    const jsonLookup = await request(app)
      .get('/r5/CodeSystem/$lookup?system=http://hl7.org/fhir/administrative-gender&code=female')
      .set('Accept', 'application/fhir+json')
      .expect(200);
    expect(jsonLookup.headers['x-robots-tag']).toBeUndefined();

    const landing = await request(app)
      .get('/r5/')
      .set('Accept', 'text/html')
      .expect(200);
    expect(landing.headers['x-robots-tag']).toBeUndefined();
    expect(landing.text).not.toContain('<meta name="robots"');
  });
});
