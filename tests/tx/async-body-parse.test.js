// A JSON body to a tx endpoint: parsed a piece at a time when it is asyncParseMB or bigger, in one
// go when smaller, with the same result; application/json read as bytes for that (keepJsonRaw);
// and the duplicate property check left out for the FHIR validator and the IG Publisher.

const express = require('express');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { preBodyMiddleware } = require('../../library/server/pre-body');
const { FHIR_RAW_JSON_TYPES } = require('../../library/server/body-limit');
const TXModule = require('../../tx/tx');

const VALIDATE = '/tx/r5/ValueSet/$validate-code';
const MESSAGE_ID = 'http://hl7.org/fhir/StructureDefinition/operationoutcome-message-id';
const VALIDATOR = 'fhir/validator/7.0.9 fhir-core/7.0.9';
const PUBLISHER = 'fhir/publisher fhir-core/7.0.9';

// a $validate-code of male in administrative-gender, padded (a long display in an extension) to about size characters
function body(size = 0, code = 'male') {
  const p = { resourceType: 'Parameters', parameter: [
    { name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' },
    { name: 'coding', valueCoding: { system: 'http://hl7.org/fhir/administrative-gender', code } },
    { name: '__padding', part: Array.from({ length: Math.ceil(size / 100) }, (_, i) => ({ name: 'p' + i, valueString: 'x'.repeat(80) })) }
  ] };
  return JSON.stringify(p);
}

// the same with a property twice (the coding's code: the second, female, is the one parsing keeps)
function duplicated(size = 0) {
  return body(size).replace('"code":"male"', '"code":"male","code":"female"');
}

function result(res) {
  return (res.body.parameter || []).find(p => p.name === 'result')?.valueBoolean;
}

describe('JSON bodies to a tx endpoint', () => {
  let tx;
  let app; // as server.js: the pre-body checks, then the body parsers, then the module
  let saved;

  beforeAll(async () => {
    const txApp = await getTestApp();
    tx = getTxModule();
    saved = tx.asyncParseBytes;
    app = express();
    app.use(preBodyMiddleware());
    app.use(express.raw({ type: FHIR_RAW_JSON_TYPES, limit: '50mb' }));
    const rawJson = express.raw({ type: 'application/json', limit: '50mb' });
    app.use((req, res, next) => (req.keepJsonRaw ? rawJson(req, res, next) : next()));
    app.use(express.json({ limit: '50mb', verify: (req, res, buf) => { req.rawBody = buf; } }));
    app.use(txApp);
  });

  afterEach(() => {
    tx.asyncParseBytes = saved;
  });

  afterAll(async () => {
    await shutdownTestApp();
  });

  const post = (text, type = 'application/fhir+json', userAgent = 'test-client') =>
    request(app).post(VALIDATE).set('Content-Type', type).set('User-Agent', userAgent).set('Accept', 'application/fhir+json').send(text);

  test('asyncParseBytes: MB from the setting; 10 MB by default; 0 = never; nonsense = the default', () => {
    expect(TXModule.asyncParseBytes({})).toBe(10 * 1024 * 1024);
    expect(TXModule.asyncParseBytes({ asyncParseMB: 2.5 })).toBe(2.5 * 1024 * 1024);
    expect(TXModule.asyncParseBytes({ asyncParseMB: 0 })).toBe(Infinity);
    expect(TXModule.asyncParseBytes({ asyncParseMB: -1 })).toBe(10 * 1024 * 1024);
    expect(TXModule.asyncParseBytes({ asyncParseMB: 'big' })).toBe(10 * 1024 * 1024);
  });

  test('the same answer parsed in one go or a piece at a time, application/fhir+json and application/json', async () => {
    for (const limit of [Infinity, 1]) {
      tx.asyncParseBytes = limit;
      for (const type of ['application/fhir+json', 'application/json', 'application/json; charset=utf-8']) {
        for (const [code, valid] of [['male', true], ['nonsense', false]]) {
          const res = await post(body(600000, code), type);
          expect([limit, type, code, res.status]).toEqual([limit, type, code, 200]);
          expect(result(res)).toBe(valid);
        }
      }
    }
  });

  test('invalid JSON is a 400 (INVALID_JSON) either way', async () => {
    for (const limit of [Infinity, 1]) {
      tx.asyncParseBytes = limit;
      for (const type of ['application/fhir+json', 'application/json']) {
        const res = await post(body(1000).slice(0, -3), type);
        expect([limit, type, res.status]).toEqual([limit, type, 400]);
        expect(JSON.stringify(res.body)).toContain('INVALID_JSON');
      }
    }
  });

  test('a property twice is refused, from anyone but the validator and the IG Publisher', async () => {
    for (const limit of [Infinity, 1]) {
      tx.asyncParseBytes = limit;
      for (const type of ['application/fhir+json', 'application/json']) {
        for (const [userAgent, refused] of [['test-client', true], [VALIDATOR, false], [PUBLISHER, false],
          ['fhir/main-build fhir-core/7.0.9', true], ['hapi-fhir-tooling-client', true]]) {
          const res = await post(duplicated(300000), type, userAgent);
          expect([limit, type, userAgent, res.status]).toEqual([limit, type, userAgent, refused ? 400 : 200]);
          if (refused) {
            expect(res.body.issue[0].extension.find(e => e.url === MESSAGE_ID).valueString).toBe('DUPLICATE_JSON_PROPERTY_REJECTED');
            expect(res.body.issue[0].expression).toEqual(['Parameters.parameter[1].valueCoding']);
          } else {
            // the last of the two, as JSON.parse keeps
            expect(result(res)).toBe(true);
            expect(JSON.stringify(res.body)).toContain('female');
          }
        }
      }
    }
  });

  test('skipsDuplicateCheck: the validator and the IG Publisher only', () => {
    expect(TXModule.skipsDuplicateCheck(VALIDATOR)).toBe(true);
    expect(TXModule.skipsDuplicateCheck(PUBLISHER)).toBe(true);
    expect(TXModule.skipsDuplicateCheck('fhir/publisher/2.0.15 fhir-core/7.0.9')).toBe(true);
    expect(TXModule.skipsDuplicateCheck('fhir/main-build fhir-core/7.0.9')).toBe(false);
    expect(TXModule.skipsDuplicateCheck('hapi-fhir-tooling-client')).toBe(false);
    expect(TXModule.skipsDuplicateCheck('curl/8.0')).toBe(false);
    expect(TXModule.skipsDuplicateCheck(undefined)).toBe(false);
  });

  test('keepJsonRaw: POST and PUT to a tx endpoint only, and it never answers', () => {
    const req = (method, path) => ({ method, path, baseUrl: '' });
    for (const [method, path, kept] of [['POST', '/tx/r5/ValueSet/$validate-code', true], ['PUT', '/tx/r5/ValueSet/x', true],
      ['GET', '/tx/r5/ValueSet/$validate-code', false], ['POST', '/other/thing', false], ['POST', '/tx/r5', false]]) {
      const r = req(method, path);
      expect(tx.keepJsonRaw(r)).toBe(false);
      expect([method, path, !!r.keepJsonRaw]).toEqual([method, path, kept]);
    }
  });

  test('an empty application/json body is {}, as express.json made it', async () => {
    const res = await request(app).post(VALIDATE).set('Content-Type', 'application/json').send('');
    expect(res.status).not.toBe(500);
  });
});
