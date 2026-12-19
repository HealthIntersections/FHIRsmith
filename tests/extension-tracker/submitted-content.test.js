// Anyone can submit to the extension tracker, so what is submitted must not be able to put
// script in its pages

const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');
const parse5 = require('parse5');
const ExtensionTrackerModule = require('../../extension-tracker/extension-tracker');
const { validateSubmission } = ExtensionTrackerModule;

const EVIL = '</script><script>alert(document.domain)</script>';
const EVIL_ATTR = '"><img src=x onerror=alert(document.domain)>';

// script elements and event handlers in a page that run the injected alert
function injected(html) {
  const found = [];
  (function walk(n) {
    // a script element of its own (the page's filter script may hold the text, escaped)
    if (n.tagName === 'script' && (n.childNodes || []).map(c => c.value).join('').trim() === 'alert(document.domain)') {
      found.push('script');
    }
    for (const a of n.attrs || []) {
      if (/^on/i.test(a.name)) {
        found.push(`${n.tagName} ${a.name}`);
      }
    }
    (n.childNodes || []).forEach(walk);
  })(parse5.parse(html));
  return found;
}

describe('extension tracker: submitted content', () => {
  let dir, app, module;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-tracker-'));
    app = express();
    module = new ExtensionTrackerModule({ countRequest() {} });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    await module.initialize({ database: path.join(dir, 'ext.db') }, app);
    // straight into the database: submissions are checked (see below), but the pages must
    // be safe whatever is in it
    await module.ingestData({
      package: 'evil' + EVIL_ATTR, version: '1.0.0' + EVIL, fhirVersion: '4.0.1', jurisdiction: EVIL_ATTR,
      extensions: [{ url: 'http://x/ext' + EVIL, title: EVIL_ATTR, types: [EVIL] }],
      profiles: { [EVIL]: [{ url: 'http://x/p' + EVIL_ATTR, title: EVIL }] },
      usage: { ['http://x/ext' + EVIL]: [EVIL_ATTR] }
    });
  });

  afterAll(async () => {
    await module.shutdown();
    jest.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test.each([
    '/ext-tracker',
    '/ext-tracker/extensions',
    '/ext-tracker/extensions/packages',
    '/ext-tracker/extensions/packages?url=' + encodeURIComponent('http://x/ext' + EVIL),
    '/ext-tracker/profiles',
    '/ext-tracker/usage',
    '/ext-tracker/usage/packages',
    '/ext-tracker/usage/packages?url=' + encodeURIComponent(EVIL) + '&location=' + encodeURIComponent(EVIL_ATTR),
    '/ext-tracker/package/' + encodeURIComponent('evil' + EVIL_ATTR),
    '/ext-tracker/package/' + encodeURIComponent(EVIL)
  ])('%s has no injected script', async (url) => {
    const res = await request(app).get(url);
    expect(res.status).toBeLessThan(500);
    expect(injected(res.text)).toEqual([]);
  });
});

// what the IG Publisher sent for the tx-ecosystem IG
const PUBLISHER = {
  package: 'hl7.fhir.uv.tx-ecosystem',
  version: '1.9.1',
  fhirVersion: '5.0.0',
  jurisdiction: '001',
  extensions: [{ url: 'http://example.org/fhir/StructureDefinition/ext', title: 'My Extension', types: ['string', 'CodeableConcept'] }],
  profiles: { Patient: [{ url: 'http://example.org/fhir/StructureDefinition/p', title: 'My Profile' }] },
  usage: {
    'http://hl7.org/fhir/StructureDefinition/structuredefinition-fmm': ['ImplementationGuide'],
    'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status': ['ImplementationGuide', 'ImplementationGuide.definition.page']
  }
};

describe('extension tracker: what a submission must look like', () => {
  test('what the IG Publisher sends is accepted', () => {
    expect(validateSubmission(PUBLISHER)).toEqual([]);
    expect(validateSubmission({ package: 'a.b', version: '0.1.0', fhirVersion: '4.0.1', extensions: [], profiles: {}, usage: {} })).toEqual([]);
    expect(validateSubmission({ ...PUBLISHER, jurisdiction: null, extensions: [{ url: 'http://x/e' }] })).toEqual([]);
  });

  test.each([
    ['not an object', []],
    ['an extra property', { ...PUBLISHER, other: 1 }],
    ['no package', { ...PUBLISHER, package: undefined }],
    ['a package that is not an id', { ...PUBLISHER, package: 'a b' }],
    ['a version with markup', { ...PUBLISHER, version: '1.0' + EVIL }],
    ['a fhirVersion that is not one', { ...PUBLISHER, fhirVersion: 'R4' }],
    ['a jurisdiction that is not a code', { ...PUBLISHER, jurisdiction: EVIL_ATTR }],
    ['an extension url that is not a URL', { ...PUBLISHER, extensions: [{ url: EVIL }] }],
    ['an extension with an extra property', { ...PUBLISHER, extensions: [{ url: 'http://x/e', x: 1 }] }],
    ['an extension type that is not a code', { ...PUBLISHER, extensions: [{ url: 'http://x/e', types: [EVIL] }] }],
    ['a profile keyed by something other than a resource type', { ...PUBLISHER, profiles: { [EVIL]: [{ url: 'http://x/p' }] } }],
    ['a profile url that is not a URL', { ...PUBLISHER, profiles: { Patient: [{ url: 'x' }] } }],
    ['a title that is not text', { ...PUBLISHER, profiles: { Patient: [{ url: 'http://x/p', title: { a: 1 } }] } }],
    ['a very long title', { ...PUBLISHER, extensions: [{ url: 'http://x/e', title: 'x'.repeat(2000) }] }],
    ['a usage key that is not a URL', { ...PUBLISHER, usage: { [EVIL]: ['Patient'] } }],
    ['a usage location that is not a path', { ...PUBLISHER, usage: { 'http://x/e': [EVIL_ATTR] } }],
    ['too many items', { ...PUBLISHER, usage: { 'http://x/e': Array(20001).fill('Patient') } }]
  ])('refused: %s', (_, data) => {
    expect(validateSubmission(data).length).toBeGreaterThan(0);
  });
});

describe('extension tracker: submitting', () => {
  let dir, app, module;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-tracker-'));
    app = express();
    module = new ExtensionTrackerModule({ countRequest() {} });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    await module.initialize({ database: path.join(dir, 'ext.db'), token: 'the-token' }, app);
  });

  afterAll(async () => {
    await module.shutdown();
    jest.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('needs the token, when one is configured', async () => {
    expect((await request(app).post('/ext-tracker').send(PUBLISHER)).status).toBe(401);
    expect((await request(app).post('/ext-tracker').set('Authorization', 'Bearer wrong').send(PUBLISHER)).status).toBe(401);
    expect((await request(app).post('/ext-tracker').set('Authorization', 'Bearer the-token').send(PUBLISHER)).status).toBe(200);
  });

  test('refuses what doesn\'t look like a publisher submission, and stores nothing from it', async () => {
    const res = await request(app).post('/ext-tracker').set('Authorization', 'Bearer the-token')
      .send({ ...PUBLISHER, package: 'other.pkg', profiles: { [EVIL]: [{ url: 'http://x/p' }] } });
    expect(res.status).toBe(400);
    expect(res.body.issues.join()).toMatch(/is not a resource type/);
    expect(module.db.get('SELECT COUNT(*) AS n FROM packages WHERE package = ?', ['other.pkg']).n).toBe(0);
    expect(module.db.get('SELECT COUNT(*) AS n FROM submissions WHERE package = ?', ['other.pkg']).n).toBe(0);
  });

  test('each package id\'s submissions are counted, across the data being replaced, and shown', async () => {
    const submit = (body) => request(app).post('/ext-tracker').set('Authorization', 'Bearer the-token').send(body);
    const before = module.db.get('SELECT n FROM submissions WHERE package = ?', [PUBLISHER.package]);
    const n0 = before ? before.n : 0;
    expect((await submit(PUBLISHER)).status).toBe(200);
    expect((await submit({ ...PUBLISHER, version: '9.9.9' })).status).toBe(200);
    expect((await submit({ ...PUBLISHER, package: 'another.pkg' })).status).toBe(200);
    const row = module.db.get('SELECT n, since, last_at FROM submissions WHERE package = ?', [PUBLISHER.package]);
    expect(row.n).toBe(n0 + 2);
    expect(row.since <= row.last_at).toBe(true);
    expect(module.db.get('SELECT n FROM submissions WHERE package = ?', ['another.pkg']).n).toBe(1);

    const home = await request(app).get('/ext-tracker');
    expect(home.text).toContain('<th>Submissions</th>');
    expect(home.text).toContain(`<td>${n0 + 2}</td>`);
    const page = await request(app).get(`/ext-tracker/package/${encodeURIComponent(PUBLISHER.package)}`);
    expect(page.text).toMatch(new RegExp(`<b>Submissions</b></td><td>${n0 + 2} since \\d{4}-\\d\\d-\\d\\d</td>`));
  });
});

describe('extension tracker: usage of one extension', () => {
  let dir, app, module;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-tracker-usage-'));
    app = express();
    module = new ExtensionTrackerModule({ countRequest() {} });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    await module.initialize({ database: path.join(dir, 'ext.db') }, app);
    await module.ingestData({
      package: 'a.b', version: '1.0.0', fhirVersion: '4.0.1', extensions: [], profiles: {},
      usage: { 'http://x/one': ['Patient', 'Observation'], 'http://x/two': ['Patient'] }
    });
  });

  afterAll(async () => {
    await module.shutdown();
    jest.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const count = (html) => Number(/<span id="usage-table-count">(\d+)<\/span>/.exec(html)[1]);

  test('?url= lists that extension\'s usages, not every one (the package pages link to it)', async () => {
    const res = await request(app).get('/ext-tracker/usage?url=' + encodeURIComponent('http://x/one'));
    expect(res.status).toBe(200);
    expect(count(res.text)).toBe(2);
    expect(res.text).not.toContain('http://x/two');
  });

  test('all of them, kept until the next submission', async () => {
    expect(count((await request(app).get('/ext-tracker/usage')).text)).toBe(3);
    expect(module.usageCache).not.toBeNull();
    await module.ingestData({
      package: 'c.d', version: '1.0.0', fhirVersion: '4.0.1', extensions: [], profiles: {},
      usage: { 'http://x/three': ['Encounter'] }
    });
    expect(module.usageCache).toBeNull();
    expect(count((await request(app).get('/ext-tracker/usage')).text)).toBe(4);
  });

  test('not kept when a submission arrives while the page is being built', async () => {
    module.usageCache = null;
    const realRows = module.rowsForUsage.bind(module);
    jest.spyOn(module, 'rowsForUsage').mockImplementationOnce(async (...args) => {
      const rows = await realRows(...args);
      await module.ingestData({
        package: 'e.f', version: '1.0.0', fhirVersion: '4.0.1', extensions: [], profiles: {},
        usage: { 'http://x/four': ['Encounter'] }
      });
      return rows;
    });
    expect(count((await request(app).get('/ext-tracker/usage')).text)).toBe(4);
    expect(module.usageCache).toBeNull();
    expect(count((await request(app).get('/ext-tracker/usage')).text)).toBe(5);
  });
});

describe('extension tracker: long values wrap', () => {
  let dir, app, module;
  const LONG = 'http://hl7.org/fhir/StructureDefinition/structuredefinition-standards-status-reason';
  const LOCATION = 'ImplementationGuide.definition.page.extension:standards-status.valueCode';

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-tracker-'));
    app = express();
    module = new ExtensionTrackerModule({ countRequest() {} });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    await module.initialize({ database: path.join(dir, 'ext.db') }, app);
    await module.ingestData({
      package: 'a.b', version: '1.0.0', fhirVersion: '4.0.1', profiles: {},
      extensions: [{ url: LONG, title: 'T', types: ['string', 'CodeableConcept'] }],
      usage: { [LONG]: [LOCATION] }
    });
  });

  afterAll(async () => {
    await module.shutdown();
    jest.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test.each(['/ext-tracker/extensions', '/ext-tracker/extensions/packages', '/ext-tracker/usage', '/ext-tracker/usage/packages', '/ext-tracker/package/a.b'])(
    '%s: break opportunities that add no text, and a space after the commas in the types', async (url) => {
      const res = await request(app).get(url);
      expect(res.status).toBe(200);
      expect(res.text).toContain('<wbr>');
      const text = res.text.replace(/<wbr>/g, '');
      expect(text).toContain(LONG);
      if (url.includes('extensions') || url.includes('package/')) {
        expect(res.text).toMatch(/(string, CodeableConcept|CodeableConcept, string)/);
      }
      if (url.includes('usage') || url.includes('package/')) {
        expect(text).toContain(LOCATION);
      }
    });
});
