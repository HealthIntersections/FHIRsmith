/**
 * UCUM's displays are only advisory (displaysAreOnlyAdvisory): they don't have the standing of other
 * code systems' displays. A display that doesn't match is only a hint (information), and the code is
 * still valid; and when a value set gives its own display for a UCUM code, the expansion has that
 * display, without the UCUM display alongside it as the correct one.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');

jest.setTimeout(60000);

const UCUM = 'http://unitsofmeasure.org';
const VS = {
  resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/ucum-advisory', version: '1', status: 'active',
  compose: { include: [{ system: UCUM, concept: [{ code: 'mg', display: 'Milligrams' }, { code: 'kg' }] }] }
};

describe('UCUM displays are only advisory', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library-ucum-uri.yaml'),
      endpoints: [{ path: '/tx/r4', fhirVersion: '4.0', context: null }]
    }, app);
  }, 60000);

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  const post = (url, parameter) => request(app).post('/tx/r4' + url).set('Accept', 'application/json')
    .set('Content-Type', 'application/json').send({ resourceType: 'Parameters', parameter });
  const param = (res, name) => res.body.parameter.find(p => p.name === name);
  const displayIssues = (res) => (param(res, 'issues')?.resource.issue || [])
    .filter(i => (i.expression || []).some(e => e === 'display' || e.endsWith('.display')));
  const wrongDisplay = [{ name: 'code', valueCode: 'mg' }, { name: 'display', valueString: 'not the display' }];

  test.each([
    ['$validate-code on the code system', '/CodeSystem/$validate-code', [{ name: 'url', valueUri: UCUM }]],
    ['$validate-code on a value set', '/ValueSet/$validate-code', [{ name: 'valueSet', resource: VS }, { name: 'system', valueUri: UCUM }]]
  ])('%s: a wrong display is only a hint, and the code is valid', async (_, url, target) => {
    const res = await post(url, [...target, ...wrongDisplay]);
    expect(res.status).toBe(200);
    expect(param(res, 'result').valueBoolean).toBe(true);
    const issues = displayIssues(res);
    expect(issues).toHaveLength(1);
    expect(issues[0].severity).toBe('information');
    expect(issues[0].details.coding.map(c => c.code)).toContain('invalid-display');
  });

  test('$expand: the value set\'s display is the display, and the UCUM display isn\'t returned with it', async () => {
    const res = await post('/ValueSet/$expand', [{ name: 'valueSet', resource: VS }]);
    expect(res.status).toBe(200);
    const byCode = new Map(res.body.expansion.contains.map(c => [c.code, c]));
    expect(byCode.get('mg').display).toBe('Milligrams');
    expect(byCode.get('mg').designation).toBeUndefined();
    // a code the value set gives no display for has UCUM's
    expect(byCode.get('kg').display).toBeTruthy();
    expect(byCode.get('kg').display).not.toBe('Milligrams');
  });
});
