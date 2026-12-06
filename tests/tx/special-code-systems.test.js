// A code system the server supports itself - a provider of its own (UCUM here; LOINC, SNOMED CT...),
// one from fhir.tx.support, or one listed in modules.tx.specialCodeSystems - may be sent (as a
// tx-resource, or as the operation's codeSystem) only by someone logged in with the tx role
// upload-special-code-systems; anyone else is refused (403), and told who to ask.

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const { Provider } = require('../../tx/provider');
const { auth, setupAuth, makeUser, tokenFor } = require('../helpers/auth');

const ADMIN = 'tx-admin@example.org';
const ROLE = 'upload-special-code-systems';

const ucum = {
  resourceType: 'CodeSystem', url: 'http://unitsofmeasure.org', version: '2.2', status: 'active', content: 'fragment',
  concept: [{ code: 'mg', display: 'milligram' }]
};
const listed = {
  resourceType: 'CodeSystem', url: 'http://example.org/listed', version: '1', status: 'active', content: 'complete',
  concept: [{ code: 'a', display: 'A' }]
};
const ordinary = { ...listed, url: 'http://example.org/ordinary' };

describe('tx: sending a code system the server supports itself', () => {
  let app;
  let tx;
  let plain;
  let uploader;
  let admin;

  beforeAll(async () => {
    setupAuth();
    plain = tokenFor(await makeUser('plain', 'a-long-enough-password'));
    uploader = tokenFor(await makeUser('uploader', 'a-long-enough-password', { roles: [['tx', ROLE]] }));
    admin = tokenFor(await makeUser('root', 'a-long-enough-password', { admin: true }));
    app = express();
    app.use(auth.pages);
    app.use(express.json());
    tx = new TXModule();
    await tx.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-ucum-uri.yaml'),
      endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }],
      specialCodeSystems: ['http://example.org/listed|1']
    }, app, { administratorEmail: ADMIN });
  }, 60000);

  afterAll(async () => {
    await tx.shutdown();
    auth.shutdown();
  });

  const validate = (cs, token, name = 'tx-resource') => {
    const r = request(app).post('/tx/r5/CodeSystem/$validate-code')
      .set('Accept', 'application/json').set('Content-Type', 'application/json');
    if (token) {
      r.set('Authorization', `Bearer ${token}`);
    }
    return r.send({
      resourceType: 'Parameters', parameter: [
        { name: 'url', valueUri: cs.url }, { name: 'code', valueCode: cs.concept[0].code },
        { name, resource: cs }
      ]
    });
  };

  const refused = (res, what) => {
    expect(res.status).toBe(403);
    expect(res.body.resourceType).toBe('OperationOutcome');
    const issue = res.body.issue[0];
    expect(issue.code).toBe('forbidden');
    expect(issue.extension).toEqual([{ url: 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id', valueString: 'TX_SPECIAL_CODE_SYSTEM_SENT' }]);
    expect(issue.details.text).toContain(what);
    expect(issue.details.text).toContain(`'${ROLE}'`);
    expect(issue.details.text).toContain(ADMIN);
  };

  test('the role is one the users pages offer', () => {
    expect(auth.roleDefs.get('tx').map(r => r.role)).toEqual([ROLE]);
  });

  test('one the server has a provider for: refused, unless logged in with the role', async () => {
    refused(await validate(ucum), 'http://unitsofmeasure.org|2.2');
    refused(await validate(ucum, plain), 'http://unitsofmeasure.org|2.2');
    expect((await validate(ucum, uploader)).status).toBe(200);
    // an administrator has every role
    expect((await validate(ucum, admin)).status).toBe(200);
  });

  test('as the operation\'s codeSystem too', async () => {
    refused(await validate(ucum, null, 'codeSystem'), 'http://unitsofmeasure.org');
  });

  test('one listed in modules.tx.specialCodeSystems (whatever its version); others are fine', async () => {
    refused(await validate(listed), 'http://example.org/listed|1');
    refused(await validate({ ...listed, version: '2' }), 'http://example.org/listed|2');
    expect((await validate(listed, uploader)).status).toBe(200);
    expect((await validate(ordinary)).status).toBe(200);
  });

  test('into a client side cache', async () => {
    const res = await request(app).post('/tx/r5/$cache-control?mode=start')
      .set('Accept', 'application/json').set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [{ name: 'tx-resource', resource: ucum }] });
    refused(res, 'http://unitsofmeasure.org');
  });

  test('specialCodeSystems must be a list of urls', () => {
    expect(TXModule.specialCodeSystems({})).toEqual(new Set());
    expect(TXModule.specialCodeSystems({ specialCodeSystems: ['http://a.org/cs|2', ' http://b.org/cs '] })).toEqual(new Set(['http://a.org/cs', 'http://b.org/cs']));
    expect(() => TXModule.specialCodeSystems({ specialCodeSystems: 'http://a.org/cs' })).toThrow(/must be a list/);
    expect(() => TXModule.specialCodeSystems({ specialCodeSystems: [''] })).toThrow(/must be a list/);
  });
});

describe('Provider.specialCodeSystem', () => {
  test('a provider of the server\'s own, or a code system from fhir.tx.support (not fhir.tx.support.tests)', () => {
    const p = new Provider();
    p.codeSystemFactories = new Map([['http://loinc.org', {}]]);
    p.codeSystems = new Map();
    const cs = (url, pid) => ({ url, vurl: url + '|1', version: '1', sourcePackage: pid, isMoreRecent: () => true });
    p.addCodeSystem(cs('urn:iso:std:iso:11073:10101', 'fhir.tx.support#1.0.5'));
    p.addCodeSystem(cs('http://example.org/r4-support', 'fhir.tx.support.r4#0.1.0'));
    p.addCodeSystem(cs('http://example.org/tests', 'fhir.tx.support.tests#0.1.0'));
    p.addCodeSystem(cs('http://terminology.hl7.org/CodeSystem/x', 'hl7.terminology.r4#6.0.0'));
    expect(p.specialCodeSystem('http://loinc.org|2.83')).toBe('provider');
    expect(p.specialCodeSystem('urn:iso:std:iso:11073:10101')).toBe('fhir.tx.support');
    expect(p.specialCodeSystem('http://example.org/r4-support')).toBe('fhir.tx.support');
    expect(p.specialCodeSystem('http://example.org/tests')).toBeNull();
    expect(p.specialCodeSystem('http://terminology.hl7.org/CodeSystem/x')).toBeNull();
    expect(p.specialCodeSystem('')).toBeNull();
  });
});
