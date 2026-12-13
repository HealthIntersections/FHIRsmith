/**
 * Regression test for ISS-42:
 * STU3 ConceptMap.group.element.target.product (and dependsOn) uses 'code'
 * instead of R4's 'value'. conceptMapToR5 must map STU3 product[].code /
 * dependsOn[].code so /r3/ConceptMap/$translate emits both 'element' and
 * 'concept' parts, and conceptMapFromR5 must preserve 'code' for STU3.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const { conceptMapToR5, conceptMapFromR5 } = require('../../tx/xversion/xv-conceptmap');
const { maxBodyBytes, FHIR_RAW_JSON_TYPES, FHIR_RAW_XML_TYPES } = require('../../library/server/body-limit');

const LIBRARY = path.join(__dirname, 'fixtures', 'test-library.yaml');
const SRC = 'http://example.org/src';
const TGT = 'http://example.org/tgt';

describe('ISS-42: STU3 ConceptMap target.product[].code and dependsOn[].code conversion', () => {
  test('STU3 -> R5 -> STU3 round-trip preserves target.product[].code and dependsOn[].code', () => {
    const stu3 = {
      resourceType: 'ConceptMap',
      url: 'http://example.org/cm/stu3-rt',
      status: 'active',
      group: [{
        source: SRC,
        target: TGT,
        element: [{
          code: 'A1',
          target: [{
            code: 'B1',
            equivalence: 'equivalent',
            dependsOn: [{ property: 'http://example.org/dep', system: 'http://example.org/s', code: 'd1', display: 'Dep 1' }],
            product: [{ property: 'http://example.org/prod', system: 'http://example.org/t', code: 'mammalia', display: 'Mammals' }]
          }]
        }]
      }]
    };

    const r5 = conceptMapToR5(JSON.parse(JSON.stringify(stu3)), '3.0.2');
    expect(r5.group[0].element[0].target[0].product[0]).toMatchObject({
      property: 'http://example.org/prod',
      system: 'http://example.org/t',
      value: 'mammalia',
      display: 'Mammals'
    });
    expect(r5.group[0].element[0].target[0].dependsOn[0].value).toBe('d1');

    // Back to STU3: must use 'code', not 'value'
    const backR3 = conceptMapFromR5(r5, '3.0.2');
    expect(backR3.group[0].element[0].target[0].product[0]).toEqual({
      property: 'http://example.org/prod',
      system: 'http://example.org/t',
      code: 'mammalia',
      display: 'Mammals'
    });
    expect(backR3.group[0].element[0].target[0].dependsOn[0]).toEqual({
      property: 'http://example.org/dep',
      system: 'http://example.org/s',
      code: 'd1',
      display: 'Dep 1'
    });

    // Cross-converted to R4: must use 'value', not 'code'
    const asR4 = conceptMapFromR5(r5, '4.0.1');
    expect(asR4.group[0].element[0].target[0].product[0]).toEqual({
      property: 'http://example.org/prod',
      system: 'http://example.org/t',
      value: 'mammalia',
      display: 'Mammals'
    });
  });

  test('STU3 unmatched noMap target preserves product[].code across R3 -> R5 -> R3', () => {
    const stu3 = {
      resourceType: 'ConceptMap',
      group: [{
        element: [{
          code: 'X1',
          target: [{
            equivalence: 'unmatched',
            product: [{ property: 'http://example.org/p', system: 'http://example.org/s', code: 'c1' }]
          }]
        }]
      }]
    };

    const r5 = conceptMapToR5(JSON.parse(JSON.stringify(stu3)), '3.0.2');
    expect(r5.group[0].element[0].noMap).toBe(true);
    const backR3 = conceptMapFromR5(r5, '3.0.2');
    expect(backR3.group[0].element[0].target[0].product).toEqual([
      { property: 'http://example.org/p', system: 'http://example.org/s', code: 'c1' }
    ]);
    const asR4 = conceptMapFromR5(r5, '4.0.1');
    expect(asR4.group[0].element[0].target[0].product).toEqual([
      { property: 'http://example.org/p', system: 'http://example.org/s', value: 'c1' }
    ]);
  });

  test('R5 ConceptMap product converts to STU3 with code (not value)', () => {
    const r5 = {
      resourceType: 'ConceptMap',
      additionalAttribute: [{ code: 'taxon', uri: 'http://example.org/attr/taxon', type: 'Coding' }],
      group: [{
        source: SRC,
        target: TGT,
        element: [{
          code: 'A1',
          target: [{
            code: 'B1',
            relationship: 'equivalent',
            product: [{ attribute: 'taxon', valueCoding: { system: 'http://example.org/taxon', code: 'mammalia', display: 'Mammals' } }]
          }]
        }]
      }]
    };

    const r3 = conceptMapFromR5(r5, '3.0.2');
    expect(r3.group[0].element[0].target[0].product[0]).toEqual({
      property: 'http://example.org/attr/taxon',
      system: 'http://example.org/taxon',
      code: 'mammalia',
      display: 'Mammals'
    });
  });
});

describe('ISS-42: /tx/r3/ConceptMap/$translate emits full product (element + concept)', () => {
  let app;
  let txModule;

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
      endpoints: [{ path: '/tx/r3', fhirVersion: '3.0', context: null }]
    }, app);
  }, 120000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  function extractProducts(body) {
    const match = (body.parameter || []).find(p => p.name === 'match');
    expect(match).toBeDefined();
    return (match.part || []).filter(p => p.name === 'product').map(p => p.part);
  }

  test('JSON POST /tx/r3/ConceptMap/$translate with STU3 target.product[].code emits element and concept', async () => {
    const stu3Cm = {
      resourceType: 'ConceptMap',
      url: 'http://example.org/cm/stu3-prod',
      version: '1.0',
      status: 'active',
      group: [{
        source: SRC,
        target: TGT,
        element: [{
          code: 'dog',
          target: [{
            code: 'canis',
            equivalence: 'equivalent',
            product: [
              { property: 'http://example.org/prop/class', system: 'http://example.org/taxon', code: 'mammalia', display: 'Mammals' },
              { property: 'http://example.org/prop/note', code: 'domestic' }
            ]
          }]
        }]
      }]
    };

    const res = await request(app)
      .post('/tx/r3/ConceptMap/$translate')
      .set('Content-Type', 'application/fhir+json')
      .set('Accept', 'application/fhir+json')
      .send(JSON.stringify({
        resourceType: 'Parameters',
        parameter: [
          { name: 'url', valueUri: stu3Cm.url },
          { name: 'system', valueUri: SRC },
          { name: 'code', valueCode: 'dog' },
          { name: 'tx-resource', resource: stu3Cm }
        ]
      }));

    expect(res.status).toBe(200);
    expect(extractProducts(res.body)).toEqual([
      [
        { name: 'element', valueUri: 'http://example.org/prop/class' },
        { name: 'concept', valueCoding: { system: 'http://example.org/taxon', code: 'mammalia', display: 'Mammals' } }
      ],
      [
        { name: 'element', valueUri: 'http://example.org/prop/note' },
        { name: 'concept', valueCoding: { code: 'domestic' } }
      ]
    ]);
  });

  test('XML POST /tx/r3/ConceptMap/$translate with STU3 <product><code .../></product> emits element and concept', async () => {
    const xml =
      '<Parameters xmlns="http://hl7.org/fhir">' +
        '<parameter><name value="url"/><valueUri value="http://example.org/cm/stu3-prod-xml"/></parameter>' +
        `<parameter><name value="system"/><valueUri value="${SRC}"/></parameter>` +
        '<parameter><name value="code"/><valueCode value="dog"/></parameter>' +
        '<parameter>' +
          '<name value="tx-resource"/>' +
          '<resource>' +
            '<ConceptMap>' +
              '<url value="http://example.org/cm/stu3-prod-xml"/>' +
              '<version value="1.0"/>' +
              '<status value="active"/>' +
              '<group>' +
                `<source value="${SRC}"/>` +
                `<target value="${TGT}"/>` +
                '<element>' +
                  '<code value="dog"/>' +
                  '<target>' +
                    '<code value="canis"/>' +
                    '<equivalence value="equivalent"/>' +
                    '<product>' +
                      '<property value="http://example.org/prop/class"/>' +
                      '<system value="http://example.org/taxon"/>' +
                      '<code value="mammalia"/>' +
                    '</product>' +
                  '</target>' +
                '</element>' +
              '</group>' +
            '</ConceptMap>' +
          '</resource>' +
        '</parameter>' +
      '</Parameters>';

    const res = await request(app)
      .post('/tx/r3/ConceptMap/$translate')
      .set('Content-Type', 'application/fhir+xml')
      .set('Accept', 'application/fhir+json')
      .send(xml);

    expect(res.status).toBe(200);
    expect(extractProducts(res.body)).toEqual([
      [
        { name: 'element', valueUri: 'http://example.org/prop/class' },
        { name: 'concept', valueCoding: { system: 'http://example.org/taxon', code: 'mammalia' } }
      ]
    ]);
  });
});
