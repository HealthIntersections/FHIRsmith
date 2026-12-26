// The server tracker: what every server posts (library/server/tracker-post.js), and the
// module that receives the posts and lists the servers (tracker/tracker.js)

const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');
const TrackerModule = require('../../tracker/tracker');
const { validateSubmission, compact } = TrackerModule;
const auth = require('../../library/security/auth');
const { TrackerPoster, magicNumber, isLocalHost } = require('../../library/server/tracker-post');

const HOUR = 60 * 60 * 1000;
const log = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

function submission(extra = {}) {
  return {
    magic: magicNumber(), id: '0b3f6a52-6f7e-4e4c-9d8a-2a1b3c4d5e6f', version: '1.1.2-snapshot',
    hostName: 'tx.example.org', modules: ['packages', 'tx'], requestsPerDay: 1234, forecast: false, ...extra
  };
}

describe('tracker: submissions', () => {
  test('a server\'s submission is valid', () => {
    expect(validateSubmission(submission())).toEqual([]);
    expect(validateSubmission(submission({ hostName: null, modules: [] }))).toEqual([]);
    expect(validateSubmission(submission({ hostName: 'tx.example.org:8443' }))).toEqual([]);
    expect(validateSubmission(submission({ administratorEmail: 'admin@example.org' }))).toEqual([]);
    expect(validateSubmission(submission({ administratorEmail: null }))).toEqual([]);
  });

  test('an administrator email that isn\'t one is refused', () => {
    expect(validateSubmission(submission({ administratorEmail: 'not an email' }))).toHaveLength(1);
    expect(validateSubmission(submission({ administratorEmail: '<a>@x.org' }))).toEqual([]);
    expect(validateSubmission(submission({ administratorEmail: 42 }))).toHaveLength(1);
  });

  test('without the magic number, nothing more is said', () => {
    expect(validateSubmission(submission({ magic: 'guess' }))).toEqual(['not a FHIRsmith server submission']);
    const { magic, ...rest } = submission();
    expect(magic).toBeTruthy();
    expect(validateSubmission(rest)).toEqual(['not a FHIRsmith server submission']);
    expect(validateSubmission([])).toEqual(['the submission must be a JSON object']);
  });

  test('development copies are refused', () => {
    for (const host of ['localhost', 'localhost:3000', 'LOCALHOST', '127.0.0.1:8080', 'local.fhir.org', 'local.fhir.org:443', 'tx.local.fhir.org', 'app.localhost', '0.0.0.0']) {
      expect(validateSubmission(submission({ hostName: host }))).toHaveLength(1);
    }
  });

  test('anything but what a server posts is refused', () => {
    expect(validateSubmission(submission({ extra: 1 }))).toHaveLength(1);
    expect(validateSubmission(submission({ id: 'x' }))).toHaveLength(1);
    expect(validateSubmission(submission({ version: '<b>1</b>' }))).toHaveLength(1);
    expect(validateSubmission(submission({ hostName: '<script>' }))).toHaveLength(1);
    expect(validateSubmission(submission({ modules: ['tx', 'tx'] }))).toHaveLength(1);
    expect(validateSubmission(submission({ modules: ['Bad Module'] }))).toHaveLength(1);
    expect(validateSubmission(submission({ requestsPerDay: -1 }))).toHaveLength(1);
    expect(validateSubmission(submission({ requestsPerDay: 1.5 }))).toHaveLength(1);
    expect(validateSubmission(submission({ forecast: 'yes' }))).toHaveLength(1);
  });

  test('requests, cluster and vulnerabilities: optional (older servers), and checked', () => {
    expect(validateSubmission(submission({ requests: 50, cluster: true, vulnerabilities: false }))).toEqual([]);
    expect(validateSubmission(submission({ requests: -1 }))).toHaveLength(1);
    expect(validateSubmission(submission({ requests: '50' }))).toHaveLength(1);
    expect(validateSubmission(submission({ cluster: 'yes' }))).toHaveLength(1);
    expect(validateSubmission(submission({ vulnerabilities: 3 }))).toHaveLength(1);
  });
});

describe('tracker: module', () => {
  let dir, app, module;

  beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tracker-'));
    module = new TrackerModule({ countRequest() {}, countsSince: () => ({ total: 0, operations: {} }) });
    await module.initialize({ keepHours: 48 }, { file: path.join(dir, 'servers.json') });
    app = express();
    app.use('/tracker', module.router);
  });

  afterEach(async () => {
    await module.shutdown();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('a post is accepted and listed', async () => {
    const res = await request(app).post('/tracker').send(submission());
    expect(res.status).toBe(200);
    const json = await request(app).get('/tracker/servers.json');
    expect(json.body.servers).toHaveLength(1);
    expect(json.body.servers[0]).toMatchObject({ hostName: 'tx.example.org', version: '1.1.2-snapshot', modules: ['packages', 'tx'], requestsPerDay: 1234 });
    // the server's id is not shown
    expect(JSON.stringify(json.body)).not.toContain('0b3f6a52');
    const page = await request(app).get('/tracker');
    expect(page.status).toBe(200);
    expect(page.text).toContain('<a href="https://tx.example.org/" rel="nofollow noopener noreferrer">tx.example.org</a>');
    expect(page.text).toContain('<span title="1,234">1.2k</span>');
  });

  test('counts are shown as 2k, 4M', () => {
    expect([0, 950, 999, 1000, 1234, 2000, 15499, 150000, 999499, 999500, 4000000, 4560000, 1200000000].map(compact))
      .toEqual(['0', '950', '999', '1k', '1.2k', '2k', '15.5k', '150k', '999k', '1M', '4M', '4.6M', '1.2B']);
  });

  test('the requests a server reports are added up', async () => {
    // a server that doesn't say (before 1.2.5): no total
    await request(app).post('/tracker').send(submission());
    let json = await request(app).get('/tracker/servers.json');
    expect(json.body.servers[0].totalRequests).toBeNull();
    await request(app).post('/tracker').send(submission({ requests: 1500 }));
    await request(app).post('/tracker').send(submission({ requests: 2500000, cluster: true }));
    json = await request(app).get('/tracker/servers.json');
    expect(json.body.servers[0]).toMatchObject({ totalRequests: 2501500, cluster: true });
    const page = await request(app).get('/tracker');
    expect(page.text).toContain('<span title="2,501,500">2.5M</span>');
    expect(page.text).toContain('<td>yes</td>');
    // a post that doesn't say keeps what is known
    await request(app).post('/tracker').send(submission());
    expect(module.current()[0].totalRequests).toBe(2501500);
  });

  test('known vulnerabilities are shown only to this server\'s administrators', async () => {
    await request(app).post('/tracker').send(submission({ vulnerabilities: true }));
    let page = await request(app).get('/tracker');
    expect(page.text).not.toContain('vulnerabilities</strong>');
    let json = await request(app).get('/tracker/servers.json');
    expect(json.body.servers[0]).not.toHaveProperty('vulnerabilities');
    const spy = jest.spyOn(module, 'isAdministrator').mockReturnValue(true);
    page = await request(app).get('/tracker');
    expect(page.text).toContain('vulnerabilities</strong>');
    json = await request(app).get('/tracker/servers.json');
    expect(json.body.servers[0].vulnerabilities).toBe(true);
    spy.mockRestore();
  });

  test('nobody but an administrator deletes a server', async () => {
    await request(app).post('/tracker').send(submission());
    const res = await request(app).post('/tracker/delete').type('form').send({ id: submission().id });
    // (not logged in: sent to the login page)
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain('/auth/login');
    expect(module.current()).toHaveLength(1);
    // and the page has no delete button
    expect((await request(app).get('/tracker')).text).not.toContain('/tracker/delete');
  });

  test('an administrator deletes a defunct server', async () => {
    const spy = jest.spyOn(auth, 'requireAdmin').mockReturnValue((req, res, next) => { req.user = { login: 'admin' }; next(); });
    const mine = new TrackerModule({ countRequest() {} });
    await mine.initialize({}, {});
    const adminApp = express();
    adminApp.use('/tracker', mine.router);
    spy.mockRestore();
    await request(adminApp).post('/tracker').send(submission());
    await request(adminApp).post('/tracker').send(submission({ id: '1b3f6a52-6f7e-4e4c-9d8a-2a1b3c4d5e6f', hostName: 'gone.example.org' }));
    const page = mine.renderList(mine.current(), Date.now(), { admin: true, csrf: 'tok<en' });
    expect(page).toContain('action="/tracker/delete"');
    expect(page).toContain('name="id" value="1b3f6a52-6f7e-4e4c-9d8a-2a1b3c4d5e6f"');
    expect(page).toContain('name="_csrf" value="tok&lt;en"');
    // an id that isn't one, or isn't there: nothing happens
    expect((await request(adminApp).post('/tracker/delete').type('form').send({ id: 'nonsense' })).status).toBe(303);
    expect(mine.current()).toHaveLength(2);
    const res = await request(adminApp).post('/tracker/delete').type('form').send({ id: '1b3f6a52-6f7e-4e4c-9d8a-2a1b3c4d5e6f' });
    expect(res.status).toBe(303);
    expect(res.headers.location).toBe('/tracker');
    expect(mine.current().map(s => s.hostName)).toEqual(['tx.example.org']);
    // a post from another site is refused
    const cross = await request(adminApp).post('/tracker/delete').set('Origin', 'https://evil.example').type('form').send({ id: submission().id });
    expect(cross.status).toBe(403);
    expect(mine.current()).toHaveLength(1);
    await mine.shutdown();
  });

  test('a second post from the same server replaces the first', async () => {
    await request(app).post('/tracker').send(submission());
    await request(app).post('/tracker').send(submission({ requestsPerDay: 5, forecast: true }));
    const json = await request(app).get('/tracker/servers.json');
    expect(json.body.servers).toHaveLength(1);
    expect(json.body.servers[0]).toMatchObject({ requestsPerDay: 5, forecast: true });
  });

  test('bad posts are refused', async () => {
    expect((await request(app).post('/tracker').send(submission({ magic: 'x' }))).status).toBe(400);
    expect((await request(app).post('/tracker').set('Content-Type', 'application/json').send('{not json')).status).toBe(400);
    expect((await request(app).post('/tracker').send({ ...submission(), padding: 'x'.repeat(10000) })).status).toBe(413);
    const json = await request(app).get('/tracker/servers.json');
    expect(json.body.servers).toHaveLength(0);
  });

  test('a server not heard from in two days is dropped', async () => {
    await request(app).post('/tracker').send(submission());
    const now = Date.now();
    expect(module.current(now + 47 * HOUR)).toHaveLength(1);
    expect(module.current(now + 49 * HOUR)).toHaveLength(0);
  });

  test('the servers are kept across a restart', async () => {
    await request(app).post('/tracker').send(submission());
    await module.shutdown();
    const again = new TrackerModule({ countRequest() {} });
    await again.initialize({}, { file: path.join(dir, 'servers.json') });
    expect(again.current()).toHaveLength(1);
    await again.shutdown();
  });

  test('the administrator\'s email is kept, and shown only to this server\'s administrators', async () => {
    await request(app).post('/tracker').send(submission({ administratorEmail: 'admin@example.org' }));
    expect(module.current()[0].administratorEmail).toBe('admin@example.org');
    // anyone
    let page = await request(app).get('/tracker');
    expect(page.text).not.toContain('admin@example.org');
    expect(page.headers['cache-control']).toBe('private, no-store');
    let json = await request(app).get('/tracker/servers.json');
    expect(JSON.stringify(json.body)).not.toContain('admin@example.org');
    expect(json.body.servers[0]).not.toHaveProperty('administratorEmail');
    // a logged-in administrator
    const spy = jest.spyOn(module, 'isAdministrator').mockReturnValue(true);
    page = await request(app).get('/tracker');
    expect(page.text).toContain('<a href="mailto:admin@example.org">admin@example.org</a>');
    json = await request(app).get('/tracker/servers.json');
    expect(json.body.servers[0].administratorEmail).toBe('admin@example.org');
    spy.mockRestore();
    // and kept across a restart
    await module.shutdown();
    expect(fs.readFileSync(path.join(dir, 'servers.json'), 'utf8')).toContain('admin@example.org');
  });

  test('with no login system, nobody is an administrator', () => {
    expect(module.isAdministrator({ headers: {} })).toBe(false);
  });

  test('what the servers say can\'t put script in the page', () => {
    const html = module.renderList([{ hostName: '<script>alert(1)</script>', version: '<b>', modules: ['<i>'], administratorEmail: '"><script>@x.org',
      requestsPerDay: 1, forecast: false, firstSeen: Date.now(), lastSeen: Date.now() }], Date.now(), { admin: true });
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
  });
});

describe('tracker: development copies', () => {
  test('every name for the local machine, and local.fhir.org', () => {
    for (const host of ['localhost', 'localhost:3000', 'Localhost.', 'localhost.localdomain', 'dev.localhost:8080', '127.0.0.1',
      '127.1.2.3:3000', '::1', '[::1]:3000', '0.0.0.0', 'local.fhir.org', 'LOCAL.FHIR.ORG:3000', 'r4.local.fhir.org',
      'http://localhost:3000/', 'https://local.fhir.org']) {
      expect(isLocalHost(host)).toBe(true);
    }
  });

  test('but not real servers, or none', () => {
    for (const host of ['tx.fhir.org', 'fhir.org', 'localhost.example.org', 'notlocal.fhir.org', 'mylocalhost', '10.1.2.3', null, undefined, '']) {
      expect(isLocalHost(host)).toBe(false);
    }
  });
});

describe('tracker: posting', () => {
  function poster(config, count, httpPost) {
    return new TrackerPoster(config, {
      log, version: '1.1.2', hostName: 'tx.example.org', modules: () => ['tx', 'packages'],
      requestCount: () => count.value, idFile: path.join(os.tmpdir(), `tracker-id-${process.pid}`), httpPost
    });
  }

  afterAll(() => fs.rmSync(path.join(os.tmpdir(), `tracker-id-${process.pid}`), { force: true }));

  test('what is posted is what the tracker accepts', () => {
    const p = poster({}, { value: 0 });
    expect(validateSubmission(p.submission())).toEqual([]);
  });

  test('an hour up: the rate is forecast for the day', () => {
    const count = { value: 100 };
    const p = poster({}, count);
    p.since = 0;
    p.countThen = 100;
    count.value = 150;
    const s = p.submission(HOUR);
    expect(s.requestsPerDay).toBe(1200);
    expect(s.forecast).toBe(true);
  });

  test('a day after the last post: the rate is the day\'s', async () => {
    const count = { value: 0 };
    const sent = [];
    const p = poster({}, count, async (url, body) => sent.push([url, body]));
    p.since = 0;
    count.value = 50;
    await p.post(HOUR);
    count.value = 1050;
    await p.post(25 * HOUR);
    expect(sent[0][0]).toBe('https://www.healthintersections.com.au/tracker');
    expect(sent[1][1]).toMatchObject({ requestsPerDay: 1000, forecast: false, modules: ['packages', 'tx'] });
  });

  test('a failed post doesn\'t restart the measure', async () => {
    const count = { value: 0 };
    const p = poster({}, count, async () => { throw Object.assign(new Error('down'), { code: 'ECONNREFUSED' }); });
    p.since = 0;
    await p.post(HOUR);
    expect(p.since).toBe(0);
    expect(p.lastPost).toMatchObject({ ok: false, message: 'ECONNREFUSED' });
  });

  test('a development copy doesn\'t post', () => {
    for (const hostName of ['localhost:3000', 'local.fhir.org']) {
      const p = new TrackerPoster({}, { log, version: '1.1.2', hostName, modules: () => [], requestCount: () => 0, idFile: '/nonexistent/id' });
      p.start();
      expect(p.enabled).toBe(false);
      expect(p.timers).toHaveLength(0);
    }
  });

  test('"post": false: nothing is scheduled', () => {
    const p = poster({ post: false }, { value: 0 });
    p.start();
    expect(p.timers).toHaveLength(0);
    const q = poster({}, { value: 0 });
    q.start();
    expect(q.timers).toHaveLength(2);
    q.stop();
  });

  test('the requests since the last post, the cluster flag and what npm audit found are sent', async () => {
    const count = { value: 10 };
    let vulnerabilities = null;
    const p = new TrackerPoster({}, { log, version: '1.2.5', hostName: 'tx.example.org', modules: () => ['tx'], requestCount: () => count.value,
      cluster: true, vulnerabilities: () => vulnerabilities, idFile: path.join(os.tmpdir(), `tracker-id-${process.pid}`), httpPost: async () => {} });
    p.since = 0;
    count.value = 60;
    let s = p.submission(HOUR);
    expect(s).toMatchObject({ requests: 60, cluster: true });
    // npm audit hasn't run (or is off): nothing is said
    expect(s).not.toHaveProperty('vulnerabilities');
    expect(validateSubmission(s)).toEqual([]);
    await p.post(HOUR);
    count.value = 100;
    vulnerabilities = true;
    s = p.submission(25 * HOUR);
    expect(s).toMatchObject({ requests: 40, vulnerabilities: true });
    expect(validateSubmission(s)).toEqual([]);
    vulnerabilities = false;
    expect(p.submission(25 * HOUR).vulnerabilities).toBe(false);
    expect(poster({}, { value: 0 }).submission().cluster).toBe(false);
  });

  test('server.administratorEmail is sent when it is set, and not otherwise', () => {
    const make = (administratorEmail) => new TrackerPoster({}, { log, version: '1.1.2', hostName: 'tx.example.org', administratorEmail,
      modules: () => [], requestCount: () => 0, idFile: path.join(os.tmpdir(), `tracker-id-${process.pid}`) });
    const sent = make('admin@example.org').submission();
    expect(sent.administratorEmail).toBe('admin@example.org');
    expect(validateSubmission(sent)).toEqual([]);
    expect(make(undefined).submission()).not.toHaveProperty('administratorEmail');
    expect(make('nonsense').submission()).not.toHaveProperty('administratorEmail');
  });

  test('the same id each time', () => {
    const a = poster({}, { value: 0 }).submission().id;
    const b = poster({}, { value: 0 }).submission().id;
    expect(a).toBe(b);
  });
});
