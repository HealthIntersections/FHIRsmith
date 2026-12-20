//
// Copyright 2026, Health Intersections Pty Ltd (http://www.healthintersections.com.au)
//
// Licensed under BSD-3: https://opensource.org/license/bsd-3-clause
//

// The IPA tests (tester/ipa), run against this server's own rest endpoint, seeded with the IPS
// IG's "all sections" example (CC0) as IPA data (rest/library/ips-to-ipa.js), with a validator
// that finds nothing wrong (the real one needs Java, and is the validator's business); and the
// pieces: matching search results, the converter, and $docref.

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const express = require('express');
const request = require('supertest');
const { ADMIN_PASSWORD, setupAuth, mountAuth, makeUser, login, csrfOf } = require('../helpers/auth');
const htmlServer = require('../../library/html/html-server');
const TesterModule = require('../../tester/tester');
const { makeApp } = require('../rest/helpers');
const { IpaRun, isIpsDocument } = require('../../tester/ipa/run');
const m = require('../../tester/ipa/matching');
const P = require('../../tester/ipa/profiles');
const { ipsToIpa } = require('../../rest/library/ips-to-ipa');
const DOCUMENT = require('../../rest/samples/ipa/ips-all-sections.json');
const OTHER = require('../../rest/samples/ipa/ips-example-01.json');

const FHIR_JSON = 'application/fhir+json';
const TOKEN = 'the-patient-s-token';
const quiet = { info() {}, warn() {}, error() {}, debug() {} };
htmlServer.useLog(quiet);

function makeStats() {
  return { countRequest() {}, addTask() {}, taskDone() {}, taskError() {} };
}

/** Who a request to the endpoint is: with the token, someone who can do anything; without it, no one */
async function principalOf(req) {
  return req.headers.authorization === `Bearer ${TOKEN}` ? { id: 1, login: 'client', isAdmin: true, has: () => true, scopes: () => [''] } : null;
}

/** A validator that finds nothing wrong, and keeps what it was asked */
function fakeValidator() {
  return {
    calls: [],
    async validate(resource, options) {
      this.calls.push({ type: resource.resourceType, id: resource.id, profiles: options.profiles });
      return { resourceType: 'OperationOutcome', issue: [{ severity: 'information', code: 'informational', details: { text: 'All OK' } }] };
    }
  };
}

// the types the test endpoint has (tests/data/rest/r4-definitions.json)
const TYPES = ['Patient', 'Practitioner', 'PractitionerRole', 'Organization', 'AllergyIntolerance', 'Condition', 'DocumentReference', 'Immunization',
  'MedicationRequest', 'MedicationStatement', 'Medication', 'Observation', 'Device', 'Binary'];

async function seed(base, doc, prefix) {
  const { bundle, patient } = ipsToIpa(doc, { prefix, only: TYPES });
  const res = await fetch(base, { method: 'POST', headers: { 'Content-Type': FHIR_JSON, Accept: FHIR_JSON, Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(bundle) });
  if (res.status !== 200) {
    throw new Error(`the transaction failed: ${res.status} ${await res.text()}`);
  }
  return patient;
}

describe('matching search results', () => {
  test('values at a path: nested, choices, alternatives', () => {
    const r = { code: { coding: [{ system: 's', code: 'a' }] }, onsetDateTime: '2020-01-02', content: [{ attachment: { contentType: 'x/y' } }, { attachment: { contentType: 'z/w' } }] };
    expect(m.valuesAt(r, 'content.attachment.contentType')).toEqual(['x/y', 'z/w']);
    expect(m.valuesAt(r, 'onset[x]')).toEqual(['2020-01-02']);
    expect(m.valuesAt(r, ['onsetPeriod', 'onsetDateTime'])).toEqual(['2020-01-02']);
    expect(m.valuesAt(r, 'nothing.here')).toEqual([]);
  });

  test('tokens: system|code from a CodeableConcept, a code alone for a code', () => {
    expect(m.tokenFrom([{ coding: [{ code: 'x' }, { system: 's', code: 'a' }] }])).toBe('s|a');
    expect(m.tokenFrom([{ coding: [{ system: 's', code: 'a' }] }], { codeOnly: true })).toBe('a');
    expect(m.tokenFrom(['final'])).toBe('final');
    expect(m.tokenFrom([])).toBeNull();
    expect(m.tokenMatches([{ coding: [{ system: 's', code: 'a' }] }], 's|a')).toBe(true);
    expect(m.tokenMatches([{ coding: [{ system: 't', code: 'a' }] }], 's|a')).toBe(false);
    expect(m.tokenMatches(['final'], 'final')).toBe(true);
    expect(m.tokenMatches(['amended'], 'final')).toBe(false);
  });

  test('dates: a day is eq; a time is the days either side, so a time zone can\'t change what is found', () => {
    const day = m.dateSearchFrom('date', ['2020-03-01']);
    expect(day.params).toEqual([['date', 'eq2020-03-01']]);
    expect(m.dateMatches(['2020-03-01T23:30:00-05:00'], day.range)).toBe(true);
    expect(m.dateMatches(['2020-03-03'], day.range)).toBe(false);
    const time = m.dateSearchFrom('date', ['2020-03-01T23:30:00-05:00']);
    expect(time.params).toEqual([['date', 'ge2020-02-29'], ['date', 'le2020-03-02']]);
    expect(m.dateMatches([{ start: '2020-02-01', end: '2020-02-29' }], time.range)).toBe(true);
    expect(m.dateMatches([{ start: '2021-01-01' }], time.range)).toBe(false);
    expect(m.dateSearchFrom('date', ['2020'])).toBeNull();
  });

  test('strings start with the value, without case or accents', () => {
    expect(m.stringMatches(['Ménard'], 'men')).toBe(true);
    expect(m.stringMatches(['Smith'], 'mith')).toBe(false);
  });

  test('an attachment the client can\'t fetch (not http or https): a fail that says so', async () => {
    const run = new IpaRun({ base: 'https://example.org/fhir', patient: 'p' });
    const ctx = { fail: (m) => { throw new Error(m); }, note: () => {} };
    for (const url of ['file:///etc/passwd', 'data:text/plain;base64,aGk=', 'ftp://example.org/doc']) {
      await expect(run.fetchAttachment(ctx, { url }, 'DocumentReference/d')).rejects.toThrow(/a client can only fetch the document with http or https/);
    }
  });

  test('references: to the patient, and to a type on the server', () => {
    const bases = ['http://x/fhir'];
    expect(m.refersTo({ reference: 'Patient/1' }, 'Patient', '1', bases)).toBe('yes');
    expect(m.refersTo({ reference: 'http://x/fhir/Patient/1/_history/2' }, 'Patient', '1', bases)).toBe('yes');
    expect(m.refersTo({ reference: 'https://other.example/fhir/Patient/1' }, 'Patient', '1', bases)).toBe('elsewhere');
    expect(m.refersTo({ reference: 'https://x/fhir/Patient/1' }, 'Patient', '1', bases)).toBe('elsewhere');
    expect(m.refersTo({ reference: 'Patient/10' }, 'Patient', '1', bases)).toBe('no');
    expect(m.refersTo({ reference: 'http://x/fhir/Patient/10' }, 'Patient', '1', bases)).toBe('no');
    expect(m.refersTo({ reference: 'urn:uuid:Patient/1' }, 'Patient', '1', bases)).toBe('no');
    expect(m.targetOf({ reference: 'http://x/fhir/Medication/m' }, ['Medication'], 'http://x/fhir')).toEqual({ type: 'Medication', id: 'm' });
    expect(m.targetOf({ reference: 'http://y/fhir/Medication/m' }, ['Medication'], 'http://x/fhir')).toBeNull();
    expect(m.targetOf({ reference: '#med' }, ['Medication'], 'http://x/fhir')).toBeNull();
  });
});

describe('IPS documents as IPA data', () => {
  test('the record as a transaction: new ids, references followed, problem list items, the document', () => {
    const { bundle, patient, counts } = ipsToIpa(DOCUMENT, { prefix: 'ips' });
    expect(patient).toBe('ips-d174bd1a-b368-41e6-83a2-af77f2b3c60f');
    expect(bundle.type).toBe('transaction');
    expect(counts.Composition).toBeUndefined();
    expect(counts.Condition).toBe(4);
    // every reference is to something in the transaction
    const targets = new Set(bundle.entry.map(e => e.request.url));
    const refs = [];
    JSON.stringify(bundle, (k, v) => {
      if (k === 'reference') {
        refs.push(v);
      }
      return v;
    });
    expect(refs.length).toBeGreaterThan(20);
    expect(refs.filter(r => !targets.has(r))).toEqual([]);
    // Conditions are problem list items when they say nothing else
    for (const e of bundle.entry.filter(x => x.resource.resourceType === 'Condition')) {
      expect(e.resource.category.length).toBeGreaterThan(0);
    }
    const docRef = bundle.entry.find(e => e.request.url === 'DocumentReference/ips-summary').resource;
    expect(docRef.type.coding[0].code).toBe('60591-5');
    expect(docRef.subject.reference).toBe(`Patient/${patient}`);
    const binary = bundle.entry.find(e => e.request.url === docRef.content[0].attachment.url).resource;
    expect(isIpsDocument(JSON.parse(Buffer.from(binary.data, 'base64').toString('utf8')))).toBe(true);
  });

  test('a reference to something not in the document keeps what it says, without the reference', () => {
    const doc = JSON.parse(JSON.stringify(DOCUMENT));
    const cond = doc.entry.find(e => e.resource.resourceType === 'Condition').resource;
    cond.recorder = { reference: 'Practitioner/elsewhere', display: 'Dr Elsewhere' };
    const { bundle } = ipsToIpa(doc, { prefix: 'x' });
    expect(bundle.entry.find(e => e.resource.id === `x-${cond.id}`).resource.recorder).toEqual({ display: 'Dr Elsewhere' });
  });

  test('not a document', () => {
    expect(() => ipsToIpa({ resourceType: 'Bundle', type: 'collection', entry: [] })).toThrow('document');
  });
});

describe('the IPA tests against the rest endpoint', () => {
  let t;
  let base;
  let patient;
  let validator;
  let outcome;

  beforeAll(async () => {
    // reads and writes need the token; anyone can read the CapabilityStatement
    t = await makeApp('sqlite', { settings: { instantiates: [P.IPA_CAPABILITY_STATEMENTS[0]] }, principal: principalOf });
    base = `http://127.0.0.1:${t.app.address().port}/r4`;
    patient = await seed(base, DOCUMENT, 'ips');
    // someone else's record, on the same server
    await seed(base, OTHER, 'other');
    validator = fakeValidator();
    const run = new IpaRun({ base, token: TOKEN, allowPrivate: true, patient, validator: async () => validator });
    outcome = await run.run();
  }, 120000);

  afterAll(async () => {
    if (t) {
      await t.close();
    }
  });

  test('the run completes, and makes nothing', () => {
    expect(outcome.message).toBeNull();
    expect(outcome.outcome).toBe('completed');
    expect(outcome.cleanup.created).toBe(0);
  });

  // what isn't a pass here, and why
  const EXPECTED = {
    // the rest module isn't a SMART on FHIR server
    'Server / The SMART configuration': 'fail',
    // the rest module needs a login for the CapabilityStatement too, unless anonymous read is allowed
    'Server / The CapabilityStatement, without the token': 'fail',
    // the run was given a token, not authorized here (tests/tester/smart.test.js does that)
    'SMART App Launch / *': 'skip',
    // the example has no MedicationRequest, and its MedicationStatements have codes, not Medications
    'MedicationRequest / Search by patient*': 'skip',
    'MedicationRequest / Read': 'skip',
    'MedicationRequest / Conforms*': 'skip',
    'Referenced resources / Medication: *': 'skip',
    // nor a DocumentReference with a category
    'DocumentReference / Search by patient and category (MAY)': 'skip',
    // an IPS operation the rest module doesn't have
    'Documents / Patient/$summary (IPS: not required by IPA)': 'skip'
  };
  const expected = (r) => EXPECTED[`${r.group} / ${r.name}`] ||
    Object.entries(EXPECTED).find(([k]) => k.endsWith('*') && `${r.group} / ${r.name}`.startsWith(k.slice(0, -1)))?.[1] || 'pass';

  test('every test passes (but those expected not to)', () => {
    const problems = outcome.results.filter(r => r.outcome !== expected(r)).map(r => `${r.group} / ${r.name}: ${r.outcome}: ${r.message}`);
    expect(problems).toEqual([]);
  });

  test('every group of tests ran', () => {
    expect([...new Set(outcome.results.map(r => r.group))]).toEqual(['Server', 'SMART App Launch', 'Patient', ...P.CLINICAL.map(d => d.type), 'Referenced resources', 'Documents']);
    expect(outcome.results.filter(r => r.outcome === 'pass').length).toBeGreaterThan(50);
  });

  test('every resource was validated against its IPA profiles; the summary document as an IPS', () => {
    const profiles = (type) => [...new Set(validator.calls.filter(c => c.type === type).flatMap(c => c.profiles))];
    expect(profiles('Patient')).toEqual([P.PATIENT.profile]);
    expect(profiles('Condition')).toEqual([`${P.IPA}/StructureDefinition/ipa-condition`, P.PROBLEM_LIST_ITEM]);
    expect(validator.calls.filter(c => c.type === 'Immunization')).toHaveLength(8);
    expect(profiles('Bundle')).toEqual([P.IPS_BUNDLE]);
    // nothing of the other patient's
    expect(validator.calls.filter(c => String(c.id).startsWith('other-'))).toEqual([]);
  });

  test('the outcomes say what was found', () => {
    const r = (name) => outcome.results.find(x => `${x.group} / ${x.name}` === name);
    expect(r('Immunization / Search by patient (SHALL)').message).toContain('8 Immunization found');
    expect(r('MedicationRequest / Search by patient (SHALL)').message).toBe('The patient has no MedicationRequest on the server: nothing more of MedicationRequest can be tested');
    expect(r('Patient / The patient conforms to ipa-patient').message).toContain('Must Support elements no Patient here has');
    expect(r('Server / The SMART configuration').message).toContain('smart-configuration');
    // the token: used, and refused without
    expect(r('Server / Requests without the token are refused').outcome).toBe('pass');
    const exchanges = outcome.results.flatMap(x => x.exchanges);
    expect(JSON.stringify(exchanges)).not.toContain(TOKEN);
  });

  test('$docref: the summary document by default; by type; and the patient is needed', async () => {
    const get = async (q) => {
      const res = await fetch(`${base}/DocumentReference/$docref?${q}`, { headers: { Accept: FHIR_JSON, Authorization: `Bearer ${TOKEN}` } });
      return { status: res.status, body: await res.json() };
    };
    const summary = await get(`patient=${patient}`);
    expect(summary.status).toBe(200);
    expect(summary.body.type).toBe('searchset');
    expect(summary.body.entry.map(e => e.resource.id)).toEqual(['ips-summary']);
    const advance = await get(`patient=${patient}&type=http://loinc.org|75310-3`);
    expect(advance.body.entry.map(e => e.resource.id)).toEqual(['ips-advance-directive-123']);
    expect((await get(`patient=${patient}&type=http://loinc.org|11488-4`)).body.entry || []).toEqual([]);
    expect((await get('type=http://loinc.org|60591-5')).status).toBe(400);
    expect((await get(`patient=${patient}&start=yesterday`)).status).toBe(400);
    // the CapabilityStatement says so, and that the endpoint is an IPA server
    const cs = await (await fetch(`${base}/metadata`, { headers: { Accept: FHIR_JSON, Authorization: `Bearer ${TOKEN}` } })).json();
    expect(cs.instantiates).toEqual([P.IPA_CAPABILITY_STATEMENTS[0]]);
    expect(cs.rest[0].resource.find(r => r.type === 'DocumentReference').operation.map(o => o.name)).toContain('docref');
  });
});

// IPS documents made at the December 2026 connectathons (test patients, from
// healthintersections.com.au/ips; a contact email and phone number in ips-general-90 replaced
// with made-up ones): Australian and general IPSs, with urn:oid fullUrls, text-only codes,
// MedicationDispenses and the rest of what real systems produce
const CONNECTATHON = ['ips-au-57', 'ips-au-66', 'ips-au-69', 'ips-general-90'];

describe('the IPA tests against connectathon IPS documents', () => {
  let t;
  let base;
  const runs = {};

  beforeAll(async () => {
    t = await makeApp('sqlite', { settings: { instantiates: [P.IPA_CAPABILITY_STATEMENTS[0]] }, principal: principalOf });
    base = `http://127.0.0.1:${t.app.address().port}/r4`;
    const patients = {};
    // all on the server at once: each run must find only its own patient's
    for (const f of CONNECTATHON) {
      patients[f] = await seed(base, require(`../../rest/samples/ipa/${f}.json`), f);
    }
    for (const f of CONNECTATHON) {
      const validator = fakeValidator();
      runs[f] = { validator, outcome: await new IpaRun({ base, token: TOKEN, allowPrivate: true, patient: patients[f], validator: async () => validator }).run() };
    }
  }, 300000);

  afterAll(async () => {
    if (t) {
      await t.close();
    }
  });

  test.each(CONNECTATHON)('%s: nothing fails (but SMART, and the CapabilityStatement without the token)', (f) => {
    const { outcome } = runs[f];
    expect(outcome.outcome).toBe('completed');
    const problems = outcome.results.filter(r => r.outcome === 'fail' || r.outcome === 'error' || r.outcome === 'warning')
      .map(r => `${r.group} / ${r.name}`);
    expect(problems).toEqual(['Server / The CapabilityStatement, without the token', 'Server / The SMART configuration']);
  });

  test.each(CONNECTATHON)('%s: the summary document is found, and validated as an IPS', (f) => {
    const { outcome, validator } = runs[f];
    const r = outcome.results.find(x => x.name === 'Fetch the summary document');
    expect(r.outcome).toBe('pass');
    expect(r.message).toContain('is an IPS document');
    expect(validator.calls.filter(c => c.type === 'Bundle').map(c => c.profiles)).toEqual([[P.IPS_BUNDLE]]);
  });

  test('what each has, and what not', () => {
    const outcome = (f, name) => runs[f].outcome.results.find(x => `${x.group} / ${x.name}` === name);
    expect(outcome('ips-au-66', 'Immunization / Search by patient (SHALL)').message).toContain('21 Immunization found');
    expect(outcome('ips-au-57', 'Immunization / Search by patient (SHALL)').message)
      .toBe('The patient has no Immunization on the server: nothing more of Immunization can be tested');
    // au-66's Observations have codes with only text
    expect(outcome('ips-au-66', 'Observation / Search by patient and code (MAY)').message)
      .toBe('No Observation of the patient\'s has a code that can be searched by (a code: these have only text), so there is no value to search by');
    expect(outcome('ips-general-90', 'Condition / Search by patient (SHALL)').message).toContain('13 Condition found');
  });
});

/**
 * A server in front of the rest endpoint that gets things wrong: rewrite(url) gives the URL to
 * pass on, or { status } to answer with
 */
async function misbehaving(target, rewrite, alter = (url, text) => text) {
  const server = http.createServer(async (req, res) => {
    const r = rewrite(req.url);
    if (r && r.status) {
      res.writeHead(r.status, { 'Content-Type': FHIR_JSON });
      res.end(JSON.stringify({ resourceType: 'OperationOutcome', issue: [{ severity: 'error', code: 'not-supported' }] }));
      return;
    }
    const up = await fetch(target + (r || req.url), { headers: { Accept: req.headers.accept || FHIR_JSON, ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {}) } });
    res.writeHead(up.status, { 'Content-Type': up.headers.get('content-type') || FHIR_JSON });
    res.end(alter(req.url, await up.text()));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return server;
}

describe('the IPA tests against a server that gets things wrong', () => {
  let t;
  let stub;
  let outcome;

  beforeAll(async () => {
    t = await makeApp('sqlite', { settings: { anonymous: 'read' } });
    const origin = `http://127.0.0.1:${t.app.address().port}`;
    const patient = await seed(`${origin}/r4`, DOCUMENT, 'ips');
    const other = await seed(`${origin}/r4`, OTHER, 'other');
    stub = await misbehaving(origin, (url) => {
      const u = new URL(url, 'http://x');
      if (u.pathname === '/r4/Condition' && u.searchParams.has('code')) {
        // ignores code
        u.searchParams.delete('code');
        return u.pathname + u.search;
      }
      if (u.pathname === '/r4/Observation' && u.searchParams.get('patient') === patient) {
        // someone else's observations too
        u.searchParams.set('patient', `${patient},${other}`);
        return u.pathname + u.search;
      }
      if (u.pathname === '/r4/DocumentReference' && u.searchParams.has('_id')) {
        return { status: 400 };
      }
      if (u.pathname === '/r4/Immunization' && u.searchParams.has('status')) {
        return { status: 400 };
      }
      if (u.pathname === '/r4/AllergyIntolerance') {
        return { status: 404 };
      }
      return url;
    }, (url, text) => {
      // the MedicationStatements' subject: the patient's id, but on another server
      return url.startsWith('/r4/MedicationStatement') ? text.split(`"Patient/${patient}"`).join(`"https://other.example/fhir/Patient/${patient}"`) : text;
    });
    // the validator finds an error in every Immunization
    const validator = {
      async validate(resource) {
        return { resourceType: 'OperationOutcome', issue: resource.resourceType === 'Immunization'
          ? [{ severity: 'error', code: 'required', details: { text: 'Immunization.vaccineCode: minimum required = 1, but only found 0' }, expression: ['Immunization.vaccineCode'] }]
          : [] };
      }
    };
    const run = new IpaRun({ base: `http://127.0.0.1:${stub.address().port}/r4`, allowPrivate: true, patient, validator: async () => validator });
    outcome = await run.run();
  }, 120000);

  afterAll(async () => {
    if (stub) {
      stub.closeAllConnections();
      await new Promise(resolve => stub.close(resolve));
    }
    if (t) {
      await t.close();
    }
  });

  const result = (name) => {
    const r = outcome.results.find(x => `${x.group} / ${x.name}` === name);
    return `${r.outcome}: ${r.message}`;
  };

  test('not an IPA server: no instantiates', () => {
    expect(result('Server / The CapabilityStatement says the server is an IPA server')).toMatch(/^fail: The CapabilityStatement doesn't instantiate the IPA CapabilityStatement/);
  });

  test('a search parameter ignored: a warning when IPA says MAY', () => {
    expect(result('Condition / Search by patient and code (MAY)')).toMatch(/^warning: .*found all 4 of the patient's Condition, as if the server ignored code/);
  });

  test('someone else\'s data: a fail', () => {
    expect(result('Observation / Search by patient (MAY)')).toMatch(/^fail: Observation\?patient=.* found Observation that aren't the patient's \(by subject\): Observation\/other-/);
  });

  test('the patient\'s id on another server: a warning, as the test can\'t tell whether it\'s the patient', () => {
    expect(result('MedicationStatement / Search by patient (SHALL)'))
      .toMatch(/^warning: MedicationStatement\?patient=.* found MedicationStatement whose subject is Patient\/.* at another address \(https:\/\/other\.example\/fhir\/Patient\/.*\), not http:\/\/test\.example\/r4: the test can't tell whether that's this patient/);
  });

  test('a SHALL search parameter refused: a fail; a MAY one: a skip', () => {
    expect(result('DocumentReference / Search by patient and _id (SHALL)')).toMatch(/^fail: .* was refused \(400: not-supported\): IPA servers SHALL support the _id search parameter/);
    expect(result('Immunization / Search by patient and status (MAY)')).toMatch(/^skip: The server refused .* \(400: not-supported\): IPA says MAY/);
  });

  test('a type the server listed and refuses: a fail for SHALL, and the rest of the type is skipped', () => {
    expect(result('AllergyIntolerance / Search by patient (SHALL)')).toMatch(/^fail: AllergyIntolerance\?patient=.* was refused \(404: not-supported\): IPA servers SHALL support searching AllergyIntolerance by patient/);
    expect(result('AllergyIntolerance / Read')).toMatch(/^skip: AllergyIntolerance\?patient=.* was refused/);
  });

  test('what the validator finds: a fail, with its messages', () => {
    expect(result('Immunization / Conforms to ipa-immunization')).toMatch(/^fail: 8 of the 8 Immunization resources don't conform:\nImmunization\/ips-.* Immunization.vaccineCode: minimum required/);
  });

  test('no token: the refusal can\'t be tested', () => {
    expect(result('Server / Requests without the token are refused')).toMatch(/^skip: No token was given/);
  });
});

describe('IPA runs in the tester module', () => {
  let rest;
  let restBase;
  let patient;
  let app;
  let tester;
  let dir;
  let uploaded;
  let repo;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tester-ipa-'));
    rest = await makeApp('sqlite', { settings: { instantiates: [P.IPA_CAPABILITY_STATEMENTS[0]] }, principal: principalOf });
    restBase = `http://127.0.0.1:${rest.app.address().port}/r4`;
    patient = await seed(restBase, DOCUMENT, 'ips');
    await seed(restBase, OTHER, 'other');
    app = express();
    setupAuth();
    await makeUser('admin', ADMIN_PASSWORD, { admin: true });
    await makeUser('carol', 'carol-password-long-enough');
    await makeUser('dave', 'dave-password-long-enough');
    mountAuth(app);
    // where reports are sent: kept here
    uploaded = [];
    repo = http.createServer((req, res) => {
      let body = '';
      req.on('data', (c) => {
        body += c;
      });
      req.on('end', () => {
        uploaded.push(JSON.parse(body));
        res.writeHead(201, { Location: `/testing/TestReport/${uploaded.length}` });
        res.end();
      });
    });
    await new Promise(resolve => repo.listen(0, '127.0.0.1', resolve));
    tester = new TesterModule(makeStats(), quiet);
    await tester.initialize({ database: path.join(dir, 'tester.db'), allowPrivateAddresses: true, npm: { control: false },
      reportServer: `http://127.0.0.1:${repo.address().port}/testing` },
    { queueMs: 60 * 60 * 1000, autoStart: false, ipaValidator: fakeValidator(), txValidator: {} });
    app.use('/tester', tester.router);
  }, 60000);

  afterAll(async () => {
    await tester.shutdown();
    repo.closeAllConnections();
    await new Promise(resolve => repo.close(resolve));
    await rest.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  async function as(name, password) {
    const { agent } = await login(app, name, password);
    const csrf = await csrfOf(agent, '/tester?kind=ipa');
    return { agent, csrf };
  }

  async function finish() {
    for (let i = 0; i < 100 && (tester.current || tester.store.nextQueued()); i++) {
      if (tester.current) {
        await tester.current.done;
      } else {
        tester.next();
      }
    }
  }

  test('the form: a tab, the patient, the lookup, and private', async () => {
    const { agent } = await as('carol', 'carol-password-long-enough');
    const page = await agent.get('/tester?kind=ipa');
    expect(page.status).toBe(200);
    expect(page.text).toContain('<b>an IPA server</b>');
    expect(page.text).toContain('name="kind" value="ipa"');
    expect(page.text).toContain('name="patient"');
    expect(page.text).toContain('Look for the patient');
    expect(page.text).toContain('name="private"');
    expect(page.text).toContain('hl7.fhir.uv.ipa#1.1.0');
    expect(page.text).toContain('SMART App Launch isn\'t turned on on this server');
    // (the patient's id from the address, as the server's)
    expect((await agent.get('/tester?kind=ipa&patient=pat-1')).text).toContain('name="patient" required="required" maxlength="64" pattern="[A-Za-z0-9\\-.]{1,64}" value="pat-1"');
    // (what private means for the report sent to the repository)
    expect(page.text).toContain('has each test\'s outcome, but not the messages or the patient\'s id');
  });

  test('looking for a patient: with the token, IPA\'s search parameters', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const look = (body) => agent.post('/tester/ipa/patients').set('X-CSRF-Token', csrf).send(body);
    const found = await look({ server: restBase, token: TOKEN, search: { family: 'jord', nonsense: 'x' } });
    expect(found.status).toBe(200);
    expect(found.body.patients.map(p => p.id)).toEqual([patient]);
    expect(found.body.patients[0].name).toBe('Patricia JORDANA');
    // without the token the server refuses: said so
    const refused = await look({ server: restBase, search: { family: 'Doe' } });
    expect(refused.status).toBe(502);
    expect(refused.body.error).toContain('401');
    expect((await look({ server: restBase, token: TOKEN, search: {} })).status).toBe(400);
    expect((await look({ server: 'ftp://x', search: { family: 'Doe' } })).status).toBe(400);
    // not without the CSRF token, or logging in
    expect((await agent.post('/tester/ipa/patients').send({ server: restBase, search: { family: 'Doe' } })).status).toBe(403);
    expect((await request(app).post('/tester/ipa/patients').send({ server: restBase, search: { family: 'Doe' } })).status).toBe(403);
  });

  test('looking for a patient: one search at a time for each user', async () => {
    // a server that answers once it's told to
    let answer;
    const held = new Promise(resolve => {
      answer = resolve;
    });
    const slow = http.createServer(async (req, res) => {
      await held;
      res.writeHead(200, { 'Content-Type': FHIR_JSON });
      res.end(JSON.stringify({ resourceType: 'Bundle', type: 'searchset', total: 0, entry: [] }));
    });
    await new Promise(resolve => slow.listen(0, '127.0.0.1', resolve));
    try {
      const base = `http://127.0.0.1:${slow.address().port}/r4`;
      const carol = await as('carol', 'carol-password-long-enough');
      const look = (who) => who.agent.post('/tester/ipa/patients').set('X-CSRF-Token', who.csrf).send({ server: base, search: { family: 'Doe' } });
      const first = look(carol).then(r => r);
      // (the first is on its way: tester.lookups has carol)
      for (let i = 0; i < 50 && !tester.lookups.size; i++) {
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      const second = await look(carol);
      expect(second.status).toBe(429);
      expect(second.body.error).toContain('already have a search for a patient going');
      // someone else isn't held up by carol's
      const dave = await as('dave', 'dave-password-long-enough');
      const other = look(dave).then(r => r);
      answer();
      expect((await first).status).toBe(200);
      expect((await other).status).toBe(200);
      // and once it's done, carol can search again
      expect((await look(carol)).status).toBe(200);
    } finally {
      slow.closeAllConnections();
      await new Promise(resolve => slow.close(resolve));
    }
  });

  test('a run needs the patient\'s id', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    // (. and .. are made of id characters, but Patient/. is the base, and Patient/.. above it)
    for (const p of ['', 'a/b', 'x'.repeat(65), '.', '..']) {
      const r = await agent.post('/tester/run').type('form').send({ kind: 'ipa', server: restBase, patient: p, _csrf: csrf });
      expect(r.status).toBe(400);
      expect(r.text).toContain('the patient');
    }
  });

  test('a public run: everyone sees what it found; its report is sent as it is', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const r = await agent.post('/tester/run').type('form').send({ kind: 'ipa', server: restBase, token: TOKEN, patient, _csrf: csrf });
    expect(r.status).toBe(303);
    const id = r.headers.location.split('/').pop();
    await finish();
    const run = tester.store.get(id);
    expect(run.Status).toBe('completed');
    expect(run.Kind).toBe('ipa');
    expect(run.Patient).toBe(patient);
    expect(run.Pass).toBeGreaterThan(50);
    expect(tester.store.db.prepare('SELECT Token FROM Runs WHERE Id = ?').get(id).Token).toBeNull();
    const page = await request(app).get(`/tester/runs/${id}`);
    expect(page.text).toContain(`Patient/${patient}`);
    expect(page.text).toContain('8 Immunization found');
    expect(page.text).not.toContain(TOKEN);
    const report = JSON.parse((await request(app).get(`/tester/runs/${id}/report`)).text);
    expect(report.name).toBe('FHIRsmith IPA tests');
    expect(report.testScript).toMatch(/\/tester\/ipa\|/);
    const sent = uploaded[uploaded.length - 1];
    expect(sent.identifier.value).toBe(`urn:uuid:${id}`);
    expect(JSON.stringify(sent)).toContain('8 Immunization found');
  }, 120000);

  test('a private run: what it found is only for who asked for it, and the administrators; the report sent on has no messages', async () => {
    const { agent, csrf } = await as('carol', 'carol-password-long-enough');
    const r = await agent.post('/tester/run').type('form').send({ kind: 'ipa', server: restBase, token: TOKEN, patient, private: 'on', _csrf: csrf });
    const id = r.headers.location.split('/').pop();
    await finish();
    const run = tester.store.get(id);
    expect(run.Status).toBe('completed');
    expect(run.Private).toBe(1);
    const seq = tester.store.results(id).find(x => x.Name === 'Search by patient (SHALL)' && x.GroupName === 'Immunization').Seq;
    // someone else (and someone not logged in): the outcomes, not what was found
    const { agent: dave } = await as('dave', 'dave-password-long-enough');
    for (const a of [dave, request(app)]) {
      const page = await a.get(`/tester/runs/${id}`);
      expect(page.status).toBe(200);
      expect(page.text).toContain('Search by patient (SHALL)');
      expect(page.text).not.toContain('8 Immunization found');
      expect(page.text).not.toContain(patient);
      expect(page.text).not.toContain('TestReport (JSON)');
      const test = await a.get(`/tester/runs/${id}/tests/${seq}`);
      expect(test.text).toContain('The run is private');
      expect(test.text).not.toContain(patient);
      expect((await a.get(`/tester/runs/${id}/report`)).status).toBe(403);
      // (the public run before shows the patient: this one doesn't)
      expect((await a.get('/tester')).text).toContain('a patient (the run is private)');
    }
    // who asked for it, and an administrator, see it all
    const { agent: admin } = await as('admin', ADMIN_PASSWORD);
    for (const a of [agent, admin]) {
      const page = await a.get(`/tester/runs/${id}`);
      expect(page.text).toContain('8 Immunization found');
      expect(page.text).toContain(`Patient/${patient}`);
      expect((await a.get(`/tester/runs/${id}/tests/${seq}`)).text).toContain(`Immunization?patient=${patient}`);
      expect((await a.get(`/tester/runs/${id}/report`)).status).toBe(200);
    }
    // the report sent on: the outcomes, not the messages
    const sent = uploaded[uploaded.length - 1];
    expect(sent.identifier.value).toBe(`urn:uuid:${id}`);
    expect(JSON.stringify(sent)).not.toContain('Immunization found');
    expect(JSON.stringify(sent)).not.toContain(patient);
    expect(sent.test.find(x => x.name === 'Immunization: Search by patient (SHALL)').action[0].operation).toEqual({ result: 'pass', message: 'Not shown: the run is private' });
  }, 120000);
});
