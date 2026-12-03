/**
 * Implicit VCL value sets (A16): a value set url http://fhir.org/VCL?v1={percent-encoded VCL} is the
 * value set the expression is - for $expand and $validate-code by url, and as an include.valueSet,
 * which is how the VCL parser writes a sub-expression that one include can't hold.
 */

const path = require('path');
const express = require('express');
const request = require('supertest');
const TXModule = require('../../tx/tx');
const { parseVCL, VCL_URI } = require('../../vcl/vcl-parser');

jest.setTimeout(60000);

const G = 'http://hl7.org/fhir/administrative-gender';
const vclUrl = (vcl) => VCL_URI + encodeURIComponent(vcl).replace(/\(/g, '%28').replace(/\)/g, '%29');

describe('implicit VCL value sets', () => {
  let app;
  let txModule;

  beforeAll(async () => {
    app = express();
    app.use(express.json({ limit: '10mb' }));
    txModule = new TXModule();
    await txModule.initialize({
      librarySource: path.join(__dirname, 'fixtures', 'test-library.yaml'),
      endpoints: [{ path: '/tx/r5', fhirVersion: '5.0', context: null }]
    }, app);
  });

  afterAll(async () => {
    if (txModule) {
      await txModule.shutdown();
    }
  });

  async function expand(parameter) {
    const res = await request(app).post('/tx/r5/ValueSet/$expand').set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter });
    return res;
  }
  const codes = (res) => (res.body.expansion.contains || []).map(c => c.code).sort();

  test('$expand by url', async () => {
    const res = await expand([{ name: 'url', valueUri: vclUrl(`(${G})(male;female)`) }]);
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['female', 'male']);
  });

  test('$expand by url: an exclusion', async () => {
    const res = await expand([{ name: 'url', valueUri: vclUrl(`(${G})* - (${G})male`) }]);
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['female', 'other', 'unknown']);
  });

  test('$expand of a compose the parser wrote with an implicit value set: an exclusion inside a union', async () => {
    // (male or female) or (all but male): everything - the exclusion is not compose.exclude
    const vs = parseVCL(`(${G})(male;female);((${G})* - (${G})male)`);
    expect(vs.compose.include[1].valueSet[0]).toMatch(/^http:\/\/fhir\.org\/VCL\?v1=/);
    const res = await expand([{ name: 'valueSet', resource: vs }]);
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['female', 'male', 'other', 'unknown']);
  });

  test('$expand of a compose with an intersection across an implicit value set', async () => {
    // male, if it is also female: nothing
    const vs = parseVCL(`(${G})(male,female)`);
    const res = await expand([{ name: 'valueSet', resource: vs }]);
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual([]);
    const both = await expand([{ name: 'valueSet', resource: parseVCL(`(${G})((male;female),(male;other))`) }]);
    expect(codes(both)).toEqual(['male']);
  });

  test('$validate-code by url', async () => {
    const validate = async (code) => {
      const res = await request(app).post('/tx/r5/ValueSet/$validate-code').set('Content-Type', 'application/json')
        .send({ resourceType: 'Parameters', parameter: [
          { name: 'url', valueUri: vclUrl(`(${G})* - (${G})male`) }, { name: 'system', valueUri: G }, { name: 'code', valueCode: code }] });
      expect(res.status).toBe(200);
      return res.body.parameter.find(p => p.name === 'result').valueBoolean;
    };
    expect(await validate('female')).toBe(true);
    expect(await validate('male')).toBe(false);
  });

  test('a url that is not valid VCL', async () => {
    const res = await expand([{ name: 'url', valueUri: vclUrl(`(${G})(male;female`) }]);
    expect(res.status).toBe(400);
    expect(res.body.issue[0].details.text).toMatch(/is not valid VCL/);
  });
});
