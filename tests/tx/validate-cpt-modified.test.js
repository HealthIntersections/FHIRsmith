/**
 * $validate-code of a CPT expression (a code with modifiers) against a value set with the
 * filter modified = true (#486). CPT is the sqlite-v2 file converted from the fragment
 * (tx/data/cpt-fragment.db, by cpt-v2-classic)
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { importCptV2FromClassic } = require('../../tx/importers/import-cpt-v2-classic.module');
const { CptV2Factory } = require('../../tx/sqlite-v2/cpt');

const CPT = 'http://www.ama-assn.org/go/cpt';

describe('$validate-code of CPT expressions against modified = true (#486)', () => {
  let app;
  let factories;
  let had;
  let before;
  let dir;
  let factory;

  beforeAll(async () => {
    app = await getTestApp();
    dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'validate-cpt-modified-'));
    const dest = path.join(dir, 'cpt-fragment.v2.db');
    await importCptV2FromClassic({ source: path.join(__dirname, '..', '..', 'tx', 'data', 'cpt-fragment.db'), dest, overwrite: true, log: () => {} });
    factory = new CptV2Factory(getTxModule().i18n, dest);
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
    if (factory && factory.store) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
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
