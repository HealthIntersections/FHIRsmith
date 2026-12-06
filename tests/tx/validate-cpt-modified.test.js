/**
 * $validate-code of a CPT expression (a code with modifiers) against a value set with the
 * filter modified = true (#486)
 */

const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { CPTServicesFactory } = require('../../tx/cs/cs-cpt');

const CPT = 'http://www.ama-assn.org/go/cpt';

describe('$validate-code of CPT expressions against modified = true (#486)', () => {
  let app;
  let factories;
  let had;
  let before;

  beforeAll(async () => {
    app = await getTestApp();
    const factory = new CPTServicesFactory(getTxModule().i18n, path.join(__dirname, '..', '..', 'tx', 'data', 'cpt-fragment.db'), { readOnly: true });
    await factory.load();
    factories = getTxModule().endpoints[0].provider.codeSystemFactories;
    had = factories.has(CPT);
    before = factories.get(CPT);
    factories.set(CPT, factory);
  }, 60000);

  afterAll(async () => {
    if (factories) {
      if (had) {
        factories.set(CPT, before);
      } else {
        factories.delete(CPT);
      }
    }
    await shutdownTestApp();
  });

  async function validate(code, modified = 'true') {
    const res = await request(app)
      .post('/tx/r5/ValueSet/$validate-code')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter: [
        { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [
          { system: CPT, filter: [{ property: 'modified', op: '=', value: modified }] }] } } },
        { name: 'system', valueUri: CPT },
        { name: 'code', valueCode: code }
      ] });
    if (res.status !== 200) {
      throw new Error('validate failed: ' + JSON.stringify(res.body));
    }
    const p = (name) => (res.body.parameter || []).find(x => x.name === name);
    return { result: p('result').valueBoolean, message: p('message') ? p('message').valueString : null };
  }

  test('an expression is in modified = true', async () => {
    expect((await validate('99202:25')).result).toBe(true);
  });

  test('a plain code is not in modified = true', async () => {
    expect((await validate('99202')).result).toBe(false);
  });

  test('an expression is not in modified = false', async () => {
    expect((await validate('99202:25', 'false')).result).toBe(false);
  });

  test('an expression with an unknown modifier is not in, and says why', async () => {
    const r = await validate('99202:99');
    expect(r.result).toBe(false);
    expect(r.message).toContain("'99'");
  });
});
