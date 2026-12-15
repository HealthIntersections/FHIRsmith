/**
 * CodeSystem/$batch-validate-code
 *
 * On the CodeSystem route `url` names the code system (as it does for
 * CodeSystem/$validate-code): a top-level url is shared by every entry, and an
 * entry carrying a url is still a CodeSystem validation, not a ValueSet one.
 * (The tx-ecosystem cs-batch-validate tests cover the full responses.)
 */

const request = require('supertest');
const { getTestApp, shutdownTestApp } = require('./setup');
const ValueSet = require('../../tx/library/valueset');
const { CodeSystem } = require('../../tx/library/codesystem');
const { ValidateWorker } = require('../../tx/workers/validate');

const CS_URL = 'http://example.org/fhir/CodeSystem/batch-cs';
const CS = {
  resourceType: 'CodeSystem', url: CS_URL, version: '1.0.0', status: 'active', content: 'complete',
  concept: [{ code: 'a', display: 'Alpha' }, { code: 'b', display: 'Beta' }]
};

function entry(parameter) {
  return { name: 'validation', resource: { resourceType: 'Parameters', parameter } };
}

function param(r, name) {
  return (r.resource.parameter || []).find(p => p.name === name);
}

describe('CodeSystem/$batch-validate-code', () => {
  let app;

  beforeAll(async () => {
    app = await getTestApp();
  }, 60000);

  afterAll(async () => {
    await shutdownTestApp();
  });

  async function batch(parameter) {
    const res = await request(app).post('/tx/r5/CodeSystem/$batch-validate-code')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter });
    expect(res.status).toBe(200);
    return res.body.parameter;
  }

  test('a top-level url is the code system for every entry', async () => {
    const rs = await batch([
      { name: 'tx-resource', resource: CS },
      { name: 'url', valueUri: CS_URL },
      entry([{ name: 'code', valueCode: 'a' }]),
      entry([{ name: 'code', valueCode: 'zz' }]),
      entry([{ name: 'code', valueCode: 'b' }, { name: 'display', valueString: 'Beta' }])
    ]);
    expect(rs.length).toBe(3);
    expect(rs.map(r => r.resource.resourceType)).toEqual(['Parameters', 'Parameters', 'Parameters']);
    expect(rs.map(r => param(r, 'result').valueBoolean)).toEqual([true, false, true]);
    expect(param(rs[0], 'system').valueUri).toBe(CS_URL);
  });

  test('an entry with its own url is validated against that code system, not as a value set', async () => {
    const rs = await batch([
      { name: 'tx-resource', resource: CS },
      entry([{ name: 'url', valueUri: CS_URL }, { name: 'code', valueCode: 'b' }])
    ]);
    expect(rs.length).toBe(1);
    expect(param(rs[0], 'result').valueBoolean).toBe(true);
    expect(param(rs[0], 'system').valueUri).toBe(CS_URL);
  });

  test('entries with no url are validated against the system their coding names', async () => {
    const rs = await batch([
      { name: 'tx-resource', resource: CS },
      entry([{ name: 'coding', valueCoding: { system: CS_URL, code: 'a' } }]),
      entry([{ name: 'coding', valueCoding: { system: CS_URL, code: 'q' } }])
    ]);
    expect(rs.map(r => param(r, 'result').valueBoolean)).toEqual([true, false]);
  });

  // Each entry is given the batch's tx-resources (when they weren't put in a cache first), and
  // wrapped each of them again - checked, indexed and hashed for every code of the batch. The
  // entries share what the first of them made (TerminologyWorker.wrapRawResourceAsync)
  describe('the resources sent with a batch are wrapped once, not for every entry', () => {
    const VS_URL = 'http://example.org/fhir/ValueSet/batch-vs';
    const VS = { resourceType: 'ValueSet', url: VS_URL, version: '1.0.0', status: 'active', compose: { include: [{ system: CS_URL, concept: [{ code: 'a' }] }] } };
    const vsBatch = async (parameter) => {
      const res = await request(app).post('/tx/r5/ValueSet/$batch-validate-code').set('Content-Type', 'application/json')
        .send({ resourceType: 'Parameters', parameter });
      expect(res.status).toBe(200);
      return res.body.parameter.filter(p => p.name === 'validation');
    };
    const codes = ['a', 'b', 'zz', 'a', 'b', 'a'];
    const entries = () => codes.map(code => entry([{ name: 'url', valueUri: VS_URL }, { name: 'system', valueUri: CS_URL }, { name: 'code', valueCode: code }]));

    afterEach(() => {
      jest.restoreAllMocks();
    });

    test('a value set and a code system: one of each made, and every entry answered from them', async () => {
      const hashed = jest.spyOn(ValueSet.prototype, 'prepareExpansionKeyHash');
      const wrapped = jest.spyOn(ValidateWorker.prototype, 'wrapRawResource');
      const made = jest.spyOn(CodeSystem, 'createAsync');
      const rs = await vsBatch([{ name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: VS }, ...entries()]);
      expect(rs.map(r => param(r, 'result').valueBoolean)).toEqual([true, false, false, true, false, true]);
      expect(made).toHaveBeenCalledTimes(1);
      expect(wrapped).toHaveBeenCalledTimes(1);
      // (and the value set isn't hashed at all: validating doesn't use the expansion cache,
      // and with no cache of the client's nothing keeps it)
      expect(hashed).not.toHaveBeenCalled();
    });

    test('with a cache of the client\'s, the value set is hashed (the cache keeps it by its hash) - once', async () => {
      const started = await request(app).post('/tx/r5/$cache-control').set('Content-Type', 'application/json')
        .send({ resourceType: 'Parameters', parameter: [{ name: 'mode', valueCode: 'start' }] });
      expect(started.status).toBe(200);
      const cacheId = (started.body.parameter.find(p => p.name === 'cache-id') || {}).valueString || started.headers['x-cache-id'];
      expect(cacheId).toBeTruthy();
      const hashed = jest.spyOn(ValueSet.prototype, 'prepareExpansionKeyHash');
      const res = await request(app).post('/tx/r5/ValueSet/$batch-validate-code').set('Content-Type', 'application/json').set('X-Cache-Id', cacheId)
        .send({ resourceType: 'Parameters', parameter: [{ name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: VS }, ...entries()] });
      expect(res.status).toBe(200);
      expect(res.body.parameter.filter(p => p.name === 'validation').map(r => param(r, 'result').valueBoolean)).toEqual([true, false, false, true, false, true]);
      expect(hashed.mock.calls.length).toBe(1);
    });

    test('the same answers as each entry sent as a batch of its own', async () => {
      const together = await vsBatch([{ name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: VS }, ...entries()]);
      const apart = [];
      for (const e of entries()) {
        apart.push(...await vsBatch([{ name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: VS }, e]));
      }
      expect(together).toEqual(apart);
    });

    test('a resource that can\'t be used is refused for every entry, as before', async () => {
      const bad = { resourceType: 'ValueSet', url: VS_URL, version: '1.0.0', status: 'active', compose: { include: [{ system: CS_URL, concept: [{ code: 'a' }] }] },
        modifierExtension: [{ url: 'http://example.org/fhir/StructureDefinition/unknown', valueBoolean: true }] };
      const rs = await vsBatch([{ name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: bad }, ...entries().slice(0, 3)]);
      expect(rs).toHaveLength(3);
      expect(rs.map(r => r.resource.resourceType)).toEqual(['OperationOutcome', 'OperationOutcome', 'OperationOutcome']);
    });

    test('the next batch makes its own', async () => {
      const made = jest.spyOn(CodeSystem, 'createAsync');
      await vsBatch([{ name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: VS }, ...entries().slice(0, 2)]);
      await vsBatch([{ name: 'tx-resource', resource: CS }, { name: 'tx-resource', resource: VS }, ...entries().slice(0, 2)]);
      expect(made).toHaveBeenCalledTimes(2);
    });
  });
});
