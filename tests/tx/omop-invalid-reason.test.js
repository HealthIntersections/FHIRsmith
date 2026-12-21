/**
 * OMOP concepts with invalid_reason D (deleted) or U (replaced by an update) are inactive (#475).
 * In the fixture: 3000483 is valid, 40485492 has D, 44790758 has U. The fixture is written out as an
 * Athena download and imported (tx-import omop-v2).
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { importOmopV2FromAthena } = require('../../tx/importers/import-omop-v2.module');
const { FIXTURE, writeAthena } = require('../helpers/omop-athena');

const OMOP = 'https://fhir-terminology.ohdsi.org';
const VALID = '3000483';
const DELETED = '40485492';
const UPDATED = '44790758';

describe('OMOP invalid_reason (#475)', () => {
  let app;
  let factory;
  let factories;
  let keys;
  let previous;
  let dir;

  beforeAll(async () => {
    app = await getTestApp();
    dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'omop-invalid-'));
    writeAthena(FIXTURE, path.join(dir, 'athena'));
    await importOmopV2FromAthena({ source: path.join(dir, 'athena'), dest: path.join(dir, 'omop.db'), overwrite: true, log: () => {} });
    factory = await loadSqliteV2Factory(getTxModule().i18n, path.join(dir, 'omop.db'));
    factories = getTxModule().endpoints[0].provider.codeSystemFactories;
    // the system and system|version, as the library registers a provider
    keys = [OMOP, OMOP + '|' + factory.version()];
    previous = keys.map(k => [k, factories.has(k), factories.get(k)]);
    for (const k of keys) {
      factories.set(k, factory);
    }
  }, 60000);

  afterAll(async () => {
    for (const [k, had, before] of previous || []) {
      if (had) {
        factories.set(k, before);
      } else {
        factories.delete(k);
      }
    }
    if (factory) {
      factory.store.close();
    }
    await shutdownTestApp();
    if (dir) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  async function post(op, parameter) {
    const res = await request(app)
      .post('/tx/r5/' + op)
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter });
    if (res.status !== 200) {
      throw new Error(op + ' failed: ' + JSON.stringify(res.body));
    }
    return res.body;
  }

  const param = (body, name) => (body.parameter || []).find(p => p.name === name);
  const property = (body, code) => (body.parameter || []).filter(p => p.name === 'property')
    .map(p => Object.fromEntries(p.part.map(x => [x.name, x])))
    .find(p => p.code.valueCode === code);

  const valueSet = (inactive) => ({ resourceType: 'ValueSet', url: 'http://example.org/vs/p2', status: 'active',
    compose: Object.assign(inactive === undefined ? {} : { inactive },
      { include: [{ system: OMOP, concept: [{ code: DELETED }, { code: UPDATED }, { code: VALID }] }] }) });

  test.each([
    ['activeOnly', [{ name: 'activeOnly', valueBoolean: true }], undefined],
    ['compose.inactive = false', [], false]
  ])('$expand with %s: only the valid concept', async (name, extra, inactive) => {
    const body = await post('ValueSet/$expand', [{ name: 'valueSet', resource: valueSet(inactive) }, ...extra]);
    expect(body.expansion.total).toBe(1);
    expect(body.expansion.contains.map(c => c.code)).toEqual([VALID]);
  });

  test('$expand without them: the invalid concepts are listed as inactive', async () => {
    const body = await post('ValueSet/$expand', [{ name: 'valueSet', resource: valueSet() }]);
    const byCode = Object.fromEntries(body.expansion.contains.map(c => [c.code, c]));
    expect(byCode[DELETED].inactive).toBe(true);
    expect(byCode[UPDATED].inactive).toBe(true);
    expect(byCode[VALID].inactive).toBeUndefined();
  });

  test.each([[DELETED, true], [UPDATED, true], [VALID, false]])('$lookup %s: inactive = %s', async (code, inactive) => {
    const body = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: OMOP }, { name: 'code', valueCode: code }]);
    expect(property(body, 'inactive').value.valueBoolean).toBe(inactive);
  });

  test.each([DELETED, UPDATED])('CodeSystem/$validate-code %s: valid, and says it is inactive', async (code) => {
    const body = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: OMOP }, { name: 'code', valueCode: code }]);
    expect(param(body, 'result').valueBoolean).toBe(true);
    expect(param(body, 'inactive').valueBoolean).toBe(true);
  });

  test.each([
    ['activeOnly', [{ name: 'activeOnly', valueBoolean: true }], undefined],
    ['compose.inactive = false', [], false]
  ])('ValueSet/$validate-code with %s: the invalid concepts are not in', async (name, extra, inactive) => {
    for (const code of [DELETED, UPDATED]) {
      const body = await post('ValueSet/$validate-code', [{ name: 'valueSet', resource: valueSet(inactive) },
        { name: 'system', valueUri: OMOP }, { name: 'code', valueCode: code }, ...extra]);
      expect(param(body, 'result').valueBoolean).toBe(false);
    }
    const body = await post('ValueSet/$validate-code', [{ name: 'valueSet', resource: valueSet(inactive) },
      { name: 'system', valueUri: OMOP }, { name: 'code', valueCode: VALID }, ...extra]);
    expect(param(body, 'result').valueBoolean).toBe(true);
  });
});
