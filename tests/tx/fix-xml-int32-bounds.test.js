/**
 * Regression test for ISS-09 XML sibling (UPSTREAM-BUG-081):
 * XML parsing of FHIR integer, positiveInt, and unsignedInt primitives must
 * enforce 32-bit signed integer bounds (-2147483648..2147483647, >=1 for
 * positiveInt, >=0 for unsignedInt) and reject overflows with HTTP 400 rather
 * than parsing them as floats/1e+21 (which turned count="999999999999999999999"
 * into count=1 via parseInt("1e+21", 10)).
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const { maxBodyBytes, FHIR_RAW_JSON_TYPES, FHIR_RAW_XML_TYPES } = require('../../library/server/body-limit');
const { fromXml, XmlProblem } = require('../../library/fhir/fhir-xml');
const { ParametersXML } = require('../../tx/xml/parameters-xml');
const { CodeSystemXML } = require('../../tx/xml/codesystem-xml');
const { ValueSetXML } = require('../../tx/xml/valueset-xml');
const { CapabilityStatementXML } = require('../../tx/xml/capabilitystatement-xml');

const LIBRARY = path.join(__dirname, 'fixtures', 'test-library.yaml');

const paramXml = (type, value) =>
  `<Parameters xmlns="http://hl7.org/fhir"><parameter><name value="n"/><${type} value="${value}"/></parameter></Parameters>`;

describe('XML 32-bit signed FHIR integer bounds (fhir-xml and legacy xml-base)', () => {
  let app;
  let txModule;
  let r4Model;

  beforeAll(async () => {
    app = express();
    const limit = maxBodyBytes({});
    app.use(express.raw({ type: FHIR_RAW_JSON_TYPES, limit }));
    app.use(express.raw({ type: FHIR_RAW_XML_TYPES, limit }));
    app.use(express.json({ limit, verify: (req, res, buf) => {
      req.rawBody = buf;
    } }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: LIBRARY,
      endpoints: [{ path: '/tx/r4', fhirVersion: '4.0', context: null }]
    }, app);
    r4Model = txModule.xmlModels.get('4.0');
  }, 120000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  describe('model-driven fhir-xml.fromXml', () => {
    test.each([
      ['valueInteger', '-2147483648', -2147483648],
      ['valueInteger', '0', 0],
      ['valueInteger', '2147483647', 2147483647],
      ['valuePositiveInt', '1', 1],
      ['valuePositiveInt', '2147483647', 2147483647],
      ['valueUnsignedInt', '0', 0],
      ['valueUnsignedInt', '2147483647', 2147483647],
      ['valueDecimal', '1.5', 1.5],
      ['valueDecimal', '1e10', 1e10]
    ])('accepts valid %s="%s"', (el, raw, expected) => {
      const parsed = fromXml(paramXml(el, raw), r4Model);
      expect(parsed.parameter[0][el]).toBe(expected);
    });

    test.each([
      ['valueInteger', '2147483648'],
      ['valueInteger', '-2147483649'],
      ['valueInteger', '999999999999999999999'],
      ['valueInteger', '1.5'],
      ['valueInteger', '1e5'],
      ['valueInteger', '-0'],
      ['valueInteger', 'abc'],
      ['valuePositiveInt', '0'],
      ['valuePositiveInt', '-1'],
      ['valuePositiveInt', '2147483648'],
      ['valueUnsignedInt', '-1'],
      ['valueUnsignedInt', '2147483648']
    ])('rejects invalid %s="%s" with XmlProblem', (el, raw) => {
      expect(() => fromXml(paramXml(el, raw), r4Model)).toThrow(XmlProblem);
    });
  });

  describe('legacy xml-base parsers (ParametersXML, CodeSystemXML, ValueSetXML, CapabilityStatementXML)', () => {
    test('accepts boundary values and rejects out-of-range integers', () => {
      expect(ParametersXML.fromXml(paramXml('valueInteger', '2147483647')).parameter[0].valueInteger).toBe(2147483647);
      expect(ParametersXML.fromXml(paramXml('valueInteger', '-2147483648')).parameter[0].valueInteger).toBe(-2147483648);
      expect(() => ParametersXML.fromXml(paramXml('valueInteger', '2147483648'))).toThrow(/32-bit signed integer/);
      expect(() => ParametersXML.fromXml(paramXml('valueInteger', '-2147483649'))).toThrow(/32-bit signed integer/);
      expect(() => ParametersXML.fromXml(paramXml('valueInteger', '999999999999999999999'))).toThrow(/32-bit signed integer/);
      expect(() => ParametersXML.fromXml(paramXml('valuePositiveInt', '0'))).toThrow(/positiveInt/);
      expect(() => ParametersXML.fromXml(paramXml('valuePositiveInt', '-1'))).toThrow(/positiveInt/);
      expect(() => ParametersXML.fromXml(paramXml('valueUnsignedInt', '-1'))).toThrow(/unsignedInt/);
    });

    test('enforces non-negative (>= 0) unsignedInt checks on count, offset, total, and reliableCache', () => {
      const csXml = (v) => `<CodeSystem xmlns="http://hl7.org/fhir"><status value="active"/><content value="complete"/><count value="${v}"/></CodeSystem>`;
      const vsOffsetXml = (v) => `<ValueSet xmlns="http://hl7.org/fhir"><status value="active"/><expansion><timestamp value="2026-01-01"/><offset value="${v}"/></expansion></ValueSet>`;
      const vsTotalXml = (v) => `<ValueSet xmlns="http://hl7.org/fhir"><status value="active"/><expansion><timestamp value="2026-01-01"/><total value="${v}"/></expansion></ValueSet>`;
      const capXml = (v) => `<CapabilityStatement xmlns="http://hl7.org/fhir"><status value="active"/><messaging><reliableCache value="${v}"/></messaging></CapabilityStatement>`;

      expect(CodeSystemXML.fromXml(csXml('0')).count).toBe(0);
      expect(ValueSetXML.fromXml(vsOffsetXml('0')).expansion.offset).toBe(0);
      expect(ValueSetXML.fromXml(vsTotalXml('0')).expansion.total).toBe(0);
      expect(CapabilityStatementXML.fromXml(capXml('0')).messaging[0].reliableCache).toBe(0);

      expect(() => CodeSystemXML.fromXml(csXml('-1'))).toThrow(/unsignedInt/);
      expect(() => ValueSetXML.fromXml(vsOffsetXml('-1'))).toThrow(/unsignedInt/);
      expect(() => ValueSetXML.fromXml(vsTotalXml('-1'))).toThrow(/unsignedInt/);
      expect(() => CapabilityStatementXML.fromXml(capXml('-1'))).toThrow(/unsignedInt/);
    });
  });

  describe('HTTP POST /tx/r4/ValueSet/$expand with XML <valueInteger>', () => {
    const expandXml = (countValue) =>
      '<Parameters xmlns="http://hl7.org/fhir">' +
        '<parameter><name value="url"/><valueUri value="http://hl7.org/fhir/ValueSet/administrative-gender"/></parameter>' +
        `<parameter><name value="count"/><valueInteger value="${countValue}"/></parameter>` +
      '</Parameters>';

    test.each(['2147483648', '-2147483649', '999999999999999999999'])(
      'rejects out-of-range count="%s" with HTTP 400 OperationOutcome',
      async (countValue) => {
        const res = await request(app)
          .post('/tx/r4/ValueSet/$expand')
          .set('Content-Type', 'application/fhir+xml')
          .set('Accept', 'application/fhir+json')
          .send(expandXml(countValue));

        expect(res.status).toBe(400);
        expect(res.body.resourceType).toBe('OperationOutcome');
        expect(res.body.issue[0].code).toBe('invalid');
      }
    );

    test('accepts in-range count="2" with HTTP 200', async () => {
      const res = await request(app)
        .post('/tx/r4/ValueSet/$expand')
        .set('Content-Type', 'application/fhir+xml')
        .set('Accept', 'application/fhir+json')
        .send(expandXml('2'));

      expect(res.status).toBe(200);
      expect(res.body.resourceType).toBe('ValueSet');
      expect(res.body.expansion.contains.length).toBeLessThanOrEqual(2);
    });
  });
});
