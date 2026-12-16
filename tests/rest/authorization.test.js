//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// The endpoint's authorization scripts (rest/authorization/authorization.js): the chain of
// read, search and write hooks, the default, redaction, the review of search matches, and
// what a script that fails does.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { makeApp, body, FHIR_JSON } = require('./helpers');
const { checkSettings, removePath, scriptNameProblem } = require('../../rest/authorization/authorization');

const RULES = `
module.exports = {
  reviewsMatches: true,
  redacts: { Patient: ['address', 'name.given'] },
  read(r) {
    if (r.type === 'Patient' && r.id === 'secret') {
      return { decision: 'deny', message: 'Not for you' };
    }
    if (r.type === 'Patient') {
      // (changing the copy it was given does nothing: only what it answers counts)
      r.resource.gender = 'changed';
      return { decision: r.review ? 'pass' : 'allow', redact: ['address', 'name.given'] };
    }
    return r.type === 'Observation' ? 'allow' : 'pass';
  },
  search(r) {
    if (r.types.length === 1 && r.types[0] === 'Observation') {
      return { decision: 'allow', params: [['status', 'final']] };
    }
    return r.types.length === 1 && r.types[0] === 'Patient' ? 'allow' : 'pass';
  },
  write(r) {
    if (r.type !== 'Patient') {
      return 'pass';
    }
    if (r.interaction === 'delete') {
      return 'deny';
    }
    if (((r.resource.meta || {}).tag || []).some(t => t.code === 'SUBSETTED')) {
      return { decision: 'deny', message: 'A redacted copy can\\'t be written back' };
    }
    if (r.current && r.current.gender === 'female') {
      return 'deny';
    }
    return r.user && r.user.groups.some(g => g.name === 'Writers') ? 'allow' : 'pass';
  }
};`;

// asked second: it only sees what the first passes on
const BROKEN = `
let loaded = 0;
module.exports = {
  reviewsMatches: true,
  reload: async () => { loaded++; },
  read(r) {
    if (r.type === 'Condition') {
      for (;;) { /* never answers */ }
    }
    if (r.type === 'Encounter') {
      throw new Error('broken');
    }
    if (r.type === 'MedicationRequest') {
      return { decision: 'allow', redact: ['intent'] };
    }
    if (r.type === 'Device') {
      return undefined;
    }
    if (r.type === 'Organization') {
      return loaded > 0 ? { decision: 'allow', resource: { ...r.resource, name: 'Hidden' } } : 'deny';
    }
    return 'pass';
  },
  search: () => 'pass'
};`;

const admin = { id: 1, login: 'admin', name: 'Admin', isAdmin: true, has: () => true };
const reader = { id: 2, login: 'reader', name: 'Reader', isAdmin: false, has: () => true, groups: [], roles: [{ module: 'rest', role: 'write', scope: '/r4', group: 'x' }] };
const writer = { ...reader, id: 3, login: 'writer', name: 'Writer', groups: [{ id: 7, name: 'Writers' }] };
const USERS = { admin, reader, writer };

describe('rest authorization: the settings and the helpers', () => {
  test('the settings', () => {
    expect(checkSettings({ default: 'allow', scripts: ['a.js'] })).toEqual({ errors: [], warnings: [] });
    expect(checkSettings({ scripts: [] }).errors).toHaveLength(1);
    expect(checkSettings({ default: 'deny' }).warnings[0]).toMatch(/only administrators/);
    expect(checkSettings({ default: 'deny', scripts: ['../a.js', 'a.js', 'a.js'], timeoutMs: 0, track: 'yes' }).errors).toHaveLength(4);
    expect(scriptNameProblem('rules.js')).toBeNull();
    for (const bad of ['../rules.js', 'a/b.js', '.hidden.js', 'rules.txt', 'C:\\rules.js', 7]) {
      expect(scriptNameProblem(bad)).toEqual(expect.any(String));
    }
  });

  test('removing an element, wherever it repeats', () => {
    const r = { resourceType: 'Patient', name: [{ family: 'A', given: ['x'], _given: [{ id: '1' }] }, { family: 'B' }], address: [{ city: 'C' }] };
    expect(removePath(r, ['name', 'given'])).toBe(true);
    expect(removePath(r, ['address'])).toBe(true);
    expect(removePath(r, ['telecom'])).toBe(false);
    expect(r).toEqual({ resourceType: 'Patient', name: [{ family: 'A' }, { family: 'B' }] });
  });
});

describe('rest authorization: the chain', () => {
  let t;
  let dir;
  const logged = [];
  const as = (user) => ({ 'x-user': user });
  const get = (url, user = 'reader') => request(t.app).get(url).set(as(user));
  const put = (url, resource, user = 'admin') => request(t.app).put(url).set({ 'Content-Type': FHIR_JSON, ...as(user) }).send(body(resource));
  const ids = (bundle) => (bundle.entry || []).filter(e => e.resource.resourceType !== 'OperationOutcome').map(e => e.resource.id).sort();
  const decisions = () => fs.readFileSync(path.join(dir, 'rest-authorization-r4.log'), 'utf8').trim().split('\n').map(l => JSON.parse(l));

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-rest-authz-'));
    fs.writeFileSync(path.join(dir, 'rules.js'), RULES);
    fs.writeFileSync(path.join(dir, 'broken.js'), BROKEN);
    t = await makeApp('sqlite', {
      authorization: { scripts: ['rules.js', 'broken.js'], default: 'deny', timeoutMs: 100, track: true }, scriptsDir: dir, logsDir: dir,
      // (a script that fails is logged as an error: kept, not printed)
      log: { info: () => {}, warn: (m) => logged.push(m), debug: () => {}, error: (m) => logged.push(m) },
      principal: async (req) => USERS[req.get('x-user')] || null
    });
    // the administrator is not asked about
    const patient = (id, extra = {}) => ({ resourceType: 'Patient', id, name: [{ family: 'Chalmers', given: ['Peter'] }], address: [{ city: 'Melbourne' }], gender: 'male', ...extra });
    for (const r of [
      patient('p1'), patient('secret'), patient('p3', { gender: 'female' }),
      { resourceType: 'Observation', id: 'o1', status: 'final', code: { text: 'a' }, subject: { reference: 'Patient/p1' }, valueQuantity: { value: 1.50, unit: 'mg' } },
      { resourceType: 'Observation', id: 'o2', status: 'preliminary', code: { text: 'b' }, subject: { reference: 'Patient/secret' } },
      { resourceType: 'Practitioner', id: 'pr1' },
      { resourceType: 'Condition', id: 'c1', subject: { reference: 'Patient/p1' } },
      { resourceType: 'Encounter', id: 'e1', status: 'finished', class: { code: 'AMB' } },
      { resourceType: 'MedicationRequest', id: 'x1', status: 'active', intent: 'order', subject: { reference: 'Patient/p1' }, medicationCodeableConcept: { text: 'c' } },
      { resourceType: 'Device', id: 'd1' },
      { resourceType: 'Organization', id: 'org1', name: 'Real' }
    ]) {
      const done = await put(`/r4/${r.resourceType}/${r.id}`, r);
      expect(done.status).toBe(201);
    }
    // decimals written with their precision (JSON.stringify would lose it)
    for (const [url, text] of [
      ['/r4/Observation/o3', '{"resourceType":"Observation","id":"o3","status":"final","code":{"text":"d"},"valueQuantity":{"value":1.50,"unit":"mg"}}'],
      ['/r4/Organization/org2', '{"resourceType":"Organization","id":"org2","name":"Real","extension":[{"url":"http://example.org/x","valueDecimal":2.50}]}']
    ]) {
      expect((await request(t.app).put(url).set({ 'Content-Type': FHIR_JSON, ...as('admin') }).send(text)).status).toBe(201);
    }
  });

  afterAll(async () => {
    await t.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('an administrator is not asked about', async () => {
    const r = await get('/r4/Patient/secret', 'admin');
    expect(r.status).toBe(200);
    expect(r.body.address).toHaveLength(1);
    expect((await get('/r4/Practitioner/pr1', 'admin')).status).toBe(200);
  });

  test('read: allowed with a redaction, denied with the script\'s message, and the default when every script passes', async () => {
    const r = await get('/r4/Patient/p1');
    expect(r.status).toBe(200);
    expect(r.body.address).toBeUndefined();
    expect(r.body.name).toEqual([{ family: 'Chalmers' }]);
    // what the script did to its copy is not what is sent
    expect(r.body.gender).toBe('male');
    expect(r.body.meta.tag).toEqual([expect.objectContaining({ code: 'SUBSETTED' })]);
    // what is stored is as it was
    expect((await get('/r4/Patient/p1', 'admin')).body.address).toHaveLength(1);

    const denied = await get('/r4/Patient/secret');
    expect(denied.status).toBe(403);
    expect(denied.body.issue[0].diagnostics).toBe('Not for you');
    // nobody decided: the default (deny)
    const passed = await get('/r4/Practitioner/pr1');
    expect(passed.status).toBe(403);
    expect(passed.body.issue[0].diagnostics).toMatch(/authorization rules/);
    // a version is a read
    expect((await get('/r4/Patient/secret/_history/1')).status).toBe(403);
    expect((await get('/r4/Patient/p1/_history/1')).body.address).toBeUndefined();
  });

  test('decimals stay as they were written, through a script and through a changed copy', async () => {
    const text = (url) => get(url).buffer(true).parse((res, cb) => {
      let out = '';
      res.on('data', (c) => {
        out += c;
      });
      res.on('end', () => cb(null, out));
    });
    const plain = await text('/r4/Observation/o3');
    expect(plain.status).toBe(200);
    expect(plain.body).toContain('"value":1.50');
    // (the script answered a copy of the resource, with another name)
    const changed = await text('/r4/Organization/org2');
    expect(changed.body).toContain('"name":"Hidden"');
    expect(changed.body).toContain('"valueDecimal":2.50');
  });

  test('a script that fails has denied: it takes too long, throws, answers nothing, or redacts what it didn\'t declare', async () => {
    const started = Date.now();
    expect((await get('/r4/Condition/c1')).status).toBe(403);
    expect(Date.now() - started).toBeLessThan(3000);
    expect((await get('/r4/Encounter/e1')).status).toBe(403);
    expect((await get('/r4/Device/d1')).status).toBe(403);
    expect((await get('/r4/MedicationRequest/x1')).status).toBe(403);
    // and the server is still answering
    expect((await get('/r4/Patient/p1')).status).toBe(200);
    expect(logged.some(m => m.includes('broken.js: read() failed (Condition/c1): took more than 100ms'))).toBe(true);
    expect(logged.some(m => m.includes('which the script\'s redacts doesn\'t declare'))).toBe(true);
  });

  test('a script answers a changed copy once its reload hook has run', async () => {
    const r = await get('/r4/Organization/org1');
    expect(r.status).toBe(200);
    expect(r.body.name).toBe('Hidden');
    expect(r.body.meta.tag).toEqual([expect.objectContaining({ code: 'SUBSETTED' })]);
  });

  test('search: allowed, limited by more criteria, or refused; the matches are reviewed', async () => {
    const patients = await get('/r4/Patient');
    expect(patients.status).toBe(200);
    // the one the read hook refuses is left out, and the others are redacted
    expect(ids(patients.body)).toEqual(['p1', 'p3']);
    expect(patients.body.entry.every(e => e.resource.address === undefined)).toBe(true);
    expect(ids((await get('/r4/Patient', 'admin')).body)).toEqual(['p1', 'p3', 'secret']);

    // status=final is added to the search
    expect(ids((await get('/r4/Observation')).body)).toEqual(['o1', 'o3']);
    expect(ids((await get('/r4/Observation?status=preliminary')).body)).toEqual([]);
    // an include is reviewed like a match
    const inc = await get('/r4/Observation?_include=Observation:subject');
    expect(ids(inc.body)).toEqual(['o1', 'o3', 'p1']);
    expect(inc.body.entry.find(e => e.resource.id === 'p1').resource.address).toBeUndefined();

    // nobody decided: the default
    expect((await get('/r4/Practitioner')).status).toBe(403);
    expect((await get('/r4?_type=Patient,Observation')).status).toBe(403);
  });

  test('history: each version is a read', async () => {
    const h = await get('/r4/Patient/_history');
    expect(h.status).toBe(200);
    expect(ids(h.body)).toEqual(['p1', 'p3']);
    expect(h.body.entry.every(e => e.resource.address === undefined)).toBe(true);
    const one = await get('/r4/Patient/secret/_history');
    expect(one.body.entry).toEqual([]);
    expect(one.body.total).toBeUndefined();
  });

  test('write: the hook sees what is written and what is there; the default when it passes', async () => {
    const p = (id, extra = {}) => ({ resourceType: 'Patient', id, name: [{ family: 'New' }], ...extra });
    // not in the Writers group: the script passes, and the default is deny
    expect((await put('/r4/Patient/n1', p('n1'), 'reader')).status).toBe(403);
    expect((await get('/r4/Patient/n1', 'admin')).status).toBe(404);
    const made = await put('/r4/Patient/n1', p('n1', { address: [{ city: 'X' }] }), 'writer');
    expect(made.status).toBe(201);
    // what comes back is what they may read of it
    expect(made.body.address).toBeUndefined();
    expect((await request(t.app).post('/r4/Patient').set({ 'Content-Type': FHIR_JSON, ...as('writer') }).send(body(p(undefined)))).status).toBe(201);
    // the resource that is there decides (p3 is female)
    expect((await put('/r4/Patient/p3', p('p3'), 'writer')).status).toBe(403);
    // a redacted copy, sent back
    const copy = (await get('/r4/Patient/p1', 'writer')).body;
    const back = await put('/r4/Patient/p1', copy, 'writer');
    expect(back.status).toBe(403);
    expect(back.body.issue[0].diagnostics).toBe('A redacted copy can\'t be written back');
    expect((await request(t.app).delete('/r4/Patient/n1').set(as('writer'))).status).toBe(403);
    const patch = await request(t.app).patch('/r4/Patient/n1').set({ 'Content-Type': 'application/json-patch+json', ...as('writer') })
      .send(JSON.stringify([{ op: 'add', path: '/gender', value: 'other' }]));
    expect(patch.status).toBe(200);
    expect(patch.body.address).toBeUndefined();
    expect((await get('/r4/Patient/n1', 'admin')).body).toMatchObject({ gender: 'other', address: [{ city: 'X' }] });

    // in a transaction, each entry is asked about, and one refusal undoes it all
    const tx = await request(t.app).post('/r4').set({ 'Content-Type': FHIR_JSON, ...as('writer') }).send(body({
      resourceType: 'Bundle', type: 'transaction', entry: [
        { resource: p('n2'), request: { method: 'PUT', url: 'Patient/n2' } },
        { resource: { resourceType: 'Practitioner', id: 'pr2' }, request: { method: 'PUT', url: 'Practitioner/pr2' } }
      ]
    }));
    expect(tx.status).toBe(403);
    expect((await get('/r4/Patient/n2', 'admin')).status).toBe(404);
  });

  test('operations are for administrators', async () => {
    expect((await get('/r4/Patient/p1/$everything')).status).toBe(403);
    expect((await get('/r4/Patient/p1/$everything', 'admin')).status).toBe(200);
    expect((await get('/r4/metadata')).status).toBe(200);
  });

  test('the decisions are tracked', async () => {
    await get('/r4/Patient/secret');
    await get('/r4/Practitioner/pr1');
    await get('/r4/Encounter/e1');
    await new Promise(resolve => setTimeout(resolve, 100));
    const log = decisions();
    expect(log.find(d => d.target === 'Patient/secret' && d.hook === 'read')).toMatchObject({
      endpoint: '/r4', user: 2, interaction: 'read', outcome: 'deny', by: 'rules.js', steps: [{ script: 'rules.js', answer: 'deny' }]
    });
    expect(log.find(d => d.target === 'Practitioner/pr1')).toMatchObject({
      outcome: 'deny', by: 'default', steps: [{ script: 'rules.js', answer: 'pass' }, { script: 'broken.js', answer: 'pass' }]
    });
    expect(log.find(d => d.target === 'Encounter/e1')).toMatchObject({ outcome: 'deny', by: 'broken.js', steps: [{ answer: 'pass' }, { script: 'broken.js', error: 'broken' }] });
    expect(log.some(d => d.hook === 'review')).toBe(true);
    // nothing about the administrator's requests
    expect(log.some(d => d.user === 1)).toBe(false);
  });
});

describe('rest authorization: the default, and scripts that can\'t be used', () => {
  let dir;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fhirsmith-rest-authz-'));
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const principal = async (req) => USERS[req.get('x-user')] || null;

  test('no scripts: the default decides everything', async () => {
    for (const [def, status] of [['deny', 403], ['allow', 200]]) {
      const t = await makeApp('sqlite', { authorization: { default: def }, scriptsDir: dir, principal });
      try {
        await request(t.app).put('/r4/Patient/p1').set({ 'Content-Type': FHIR_JSON, 'x-user': 'admin' }).send(body({ resourceType: 'Patient', id: 'p1' }));
        expect((await request(t.app).get('/r4/Patient/p1').set('x-user', 'reader')).status).toBe(status);
        expect((await request(t.app).get('/r4/Patient').set('x-user', 'reader')).status).toBe(status);
        expect((await request(t.app).put('/r4/Patient/p2').set({ 'Content-Type': FHIR_JSON, 'x-user': 'reader' }).send(body({ resourceType: 'Patient', id: 'p2' }))).status)
          .toBe(def === 'deny' ? 403 : 201);
      } finally {
        await t.close();
      }
    }
  });

  test('a script whose reload hook has never worked denies; one that passes leaves the matches of a search alone', async () => {
    fs.writeFileSync(path.join(dir, 'notready.js'), `module.exports = {
      reviewsMatches: true,
      reload: async () => { throw new Error('no data'); },
      read: () => 'pass'
    };`);
    const errors = [];
    const log = { info: () => {}, warn: () => {}, debug: () => {}, error: (m) => errors.push(m) };
    const t = await makeApp('sqlite', { authorization: { scripts: ['notready.js'], default: 'allow' }, scriptsDir: dir, principal, log });
    try {
      await request(t.app).put('/r4/Patient/p1').set({ 'Content-Type': FHIR_JSON, 'x-user': 'admin' }).send(body({ resourceType: 'Patient', id: 'p1' }));
      expect((await request(t.app).get('/r4/Patient/p1').set('x-user', 'reader')).status).toBe(403);
      expect(errors.some(m => m.includes('reload failed') && m.includes('no data'))).toBe(true);
      // the search itself is allowed (no search hook: the default), and its match is taken out
      const s = await request(t.app).get('/r4/Patient').set('x-user', 'reader');
      expect(s.status).toBe(200);
      expect(s.body.entry || []).toEqual([]);
    } finally {
      await t.close();
    }
  });

  test('a script that isn\'t there, doesn\'t compile or declares nothing stops the endpoint opening', async () => {
    const opens = (authorization) => makeApp('sqlite', { authorization, scriptsDir: dir, principal });
    await expect(opens({ scripts: ['missing.js'], default: 'deny' })).rejects.toThrow(/authorization script missing\.js/);
    fs.writeFileSync(path.join(dir, 'syntax.js'), 'module.exports = {');
    await expect(opens({ scripts: ['syntax.js'], default: 'deny' })).rejects.toThrow(/authorization script syntax\.js/);
    fs.writeFileSync(path.join(dir, 'empty.js'), 'module.exports = {};');
    await expect(opens({ scripts: ['empty.js'], default: 'deny' })).rejects.toThrow(/no read, search or write hook/);
    fs.writeFileSync(path.join(dir, 'meta.js'), 'module.exports = { read: () => "pass", redacts: { Patient: ["meta.tag"] } };');
    await expect(opens({ scripts: ['meta.js'], default: 'deny' })).rejects.toThrow(/can't be removed/);
    await expect(opens({ scripts: ['../x.js'], default: 'deny' })).rejects.toThrow(/not a path/);
    await expect(opens({ scripts: [] })).rejects.toThrow(/default must be/);
  });
});
