/**
 * Regression test for ISS-38 & ISS-40:
 * POST operations with Content-Type: application/xml, application/xml+fhir,
 * text/xml, and application/json+fhir must be buffered by express.raw and
 * parsed into req.body (rather than leaving req.body undefined and crashing
 * $batch-validate-code with HTTP 500 or failing $expand with HTTP 400).
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const { maxBodyBytes, FHIR_RAW_JSON_TYPES, FHIR_RAW_XML_TYPES } = require('../../library/server/body-limit');

const LIBRARY = path.join(__dirname, 'fixtures', 'test-library.yaml');

const BATCH_VALIDATE_XML =
  '<Parameters xmlns="http://hl7.org/fhir">' +
    '<parameter>' +
      '<name value="validation"/>' +
      '<resource>' +
        '<Parameters>' +
          '<parameter><name value="url"/><valueUri value="http://hl7.org/fhir/ValueSet/administrative-gender"/></parameter>' +
          '<parameter><name value="system"/><valueUri value="http://hl7.org/fhir/administrative-gender"/></parameter>' +
          '<parameter><name value="code"/><valueCode value="male"/></parameter>' +
        '</Parameters>' +
      '</resource>' +
    '</parameter>' +
  '</Parameters>';

const EXPAND_XML =
  '<Parameters xmlns="http://hl7.org/fhir">' +
    '<parameter><name value="url"/><valueUri value="http://hl7.org/fhir/ValueSet/administrative-gender"/></parameter>' +
  '</Parameters>';

const EXPAND_JSON = JSON.stringify({
  resourceType: 'Parameters',
  parameter: [{ name: 'url', valueUri: 'http://hl7.org/fhir/ValueSet/administrative-gender' }]
});

describe('ISS-38 & ISS-40: raw body buffering for application/xml, application/xml+fhir, text/xml, application/json+fhir', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    const limit = maxBodyBytes({});
    // Mirror server.js body parser registration
    app.use(express.raw({ type: FHIR_RAW_JSON_TYPES, limit }));
    app.use(express.raw({ type: FHIR_RAW_XML_TYPES, limit }));
    app.use(express.json({ limit, verify: (req, res, buf) => {
      req.rawBody = buf;
    } }));

    txModule = new TXModule();
    await txModule.initialize({
      librarySource: LIBRARY,
      endpoints: [
        { path: '/tx/r4', fhirVersion: '4.0', context: null },
        { path: '/tx/r5', fhirVersion: '5.0', context: null }
      ]
    }, app);
  }, 120000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  test('FHIR_RAW_XML_TYPES and FHIR_RAW_JSON_TYPES include all accepted FHIR media types', () => {
    expect(FHIR_RAW_XML_TYPES).toEqual(expect.arrayContaining([
      'application/fhir+xml', 'application/xml', 'application/xml+fhir', 'text/xml'
    ]));
    expect(FHIR_RAW_JSON_TYPES).toEqual(expect.arrayContaining([
      'application/fhir+json', 'application/json+fhir'
    ]));
  });

  test.each(['application/xml', 'application/xml+fhir', 'text/xml'])(
    'POST /ValueSet/$batch-validate-code parses %s body instead of crashing HTTP 500',
    async (contentType) => {
      const res = await request(app)
        .post('/tx/r4/ValueSet/$batch-validate-code')
        .set('Content-Type', contentType)
        .set('Accept', 'application/fhir+json')
        .send(BATCH_VALIDATE_XML);

      expect(res.status).toBe(200);
      expect(res.body.resourceType).toBe('Parameters');
      const validation = (res.body.parameter || []).find(p => p.name === 'validation');
      expect(validation).toBeDefined();
      const resultParam = (validation.resource.parameter || []).find(p => p.name === 'result');
      expect(resultParam.valueBoolean).toBe(true);
    }
  );

  test.each(['application/xml', 'application/xml+fhir', 'text/xml'])(
    'POST /ValueSet/$expand parses %s body instead of failing HTTP 400 missing parameter',
    async (contentType) => {
      const res = await request(app)
        .post('/tx/r5/ValueSet/$expand')
        .set('Content-Type', contentType)
        .set('Accept', 'application/fhir+json')
        .send(EXPAND_XML);

      expect(res.status).toBe(200);
      expect(res.body.resourceType).toBe('ValueSet');
      const codes = (res.body.expansion?.contains || []).map(c => c.code);
      expect(codes).toContain('male');
    }
  );

  test('POST /ValueSet/$expand parses application/json+fhir body', async () => {
    const res = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json+fhir')
      .set('Accept', 'application/fhir+json')
      .send(EXPAND_JSON);

    expect(res.status).toBe(200);
    expect(res.body.resourceType).toBe('ValueSet');
    const codes = (res.body.expansion?.contains || []).map(c => c.code);
    expect(codes).toContain('male');
  });

  test('malformed XML with Content-Type: application/xml is parsed and rejected with HTTP 400', async () => {
    const res = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/xml')
      .set('Accept', 'application/fhir+json')
      .send('<Parameters xmlns="http://hl7.org/fhir"><notAnElement/></Parameters>');

    expect(res.status).toBe(400);
    expect(res.body.resourceType).toBe('OperationOutcome');
    expect(res.body.issue[0].code).toBe('invalid');
  });
});
