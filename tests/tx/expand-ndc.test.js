/**
 * $expand of NDC: the whole code system can be listed (#485), and an include with a category
 * filter and code-type = 11-digit lists the category's packages in their 11 digit form,
 * whichever filter comes first (#484)
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { NdcServicesFactory } = require('../../tx/cs/cs-ndc');
const { NdcDataMigrator } = require('../../tx/importers/import-ndc.module');
const { SqliteDatabase } = require('../../library/sql/node-sqlite');

const NDC = 'http://hl7.org/fhir/sid/ndc';

describe('$expand of NDC (#484, #485)', () => {
  let app;
  let factory;
  let factories;
  let had;
  let before;
  let all;
  let bla11;

  beforeAll(async () => {
    app = await getTestApp();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ndc-expand-'));
    const dbFile = path.join(dir, 'ndc.db');
    await new NdcDataMigrator().migrate(path.join(__dirname, '..', '..', 'tx', 'data', 'ndc'), dbFile, 'NDC-TEST-2024', { verbose: false });
    const db = new SqliteDatabase(dbFile, { readOnly: true });
    try {
      all = db.get('SELECT (SELECT COUNT(*) FROM NDCProducts) + (SELECT COUNT(*) FROM NDCPackages) AS n').n;
      bla11 = db.all(`SELECT pkg.Code11 FROM NDCPackages pkg JOIN NDCProducts p ON pkg.ProductKey = p.NDCKey
        WHERE p.Category = 'BLA' ORDER BY pkg.NDCKey`).map(r => r.Code11);
    } finally {
      db.close();
    }
    factory = new NdcServicesFactory(getTxModule().i18n, dbFile);
    await factory.load();
    factories = getTxModule().endpoints[0].provider.codeSystemFactories;
    had = factories.has(NDC);
    before = factories.get(NDC);
    factories.set(NDC, factory);
  }, 120000);

  afterAll(async () => {
    if (factories) {
      if (had) {
        factories.set(NDC, before);
      } else {
        factories.delete(NDC);
      }
    }
    if (factory) {
      await factory.close();
    }
    await shutdownTestApp();
  });

  async function expand(include, count) {
    const parameter = [{ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active',
      compose: { include: [include] } } }];
    if (count !== undefined) {
      parameter.push({ name: 'count', valueInteger: count });
    }
    const res = await request(app)
      .post('/tx/r5/ValueSet/$expand')
      .set('Content-Type', 'application/json')
      .send({ resourceType: 'Parameters', parameter });
    if (res.status !== 200) {
      throw new Error('expand failed: ' + JSON.stringify(res.body));
    }
    return res.body.expansion;
  }

  test('the test data has BLA packages', () => {
    expect(bla11.length).toBeGreaterThan(5);
  });

  describe('the whole code system (#485)', () => {
    const whole = { system: NDC };

    test('count=0: the total', async () => {
      const exp = await expand(whole, 0);
      expect(exp.total).toBe(all);
    });

    test('count=5: five codes, and the same total', async () => {
      const exp = await expand(whole, 5);
      expect(exp.contains.length).toBe(5);
      expect(exp.total).toBe(all);
    });

    test('no count: every code', async () => {
      const exp = await expand(whole);
      expect(exp.total).toBe(all);
      expect(new Set(exp.contains.map(c => c.code)).size).toBe(all);
    });
  });

  describe('category and code-type = 11-digit (#484)', () => {
    const category = { property: 'category', op: '=', value: 'BLA' };
    const elevenDigit = { property: 'code-type', op: '=', value: '11-digit' };

    test.each([
      ['category first', [category, elevenDigit]],
      ['code-type first', [elevenDigit, category]]
    ])('%s: the 11 digit codes', async (name, filter) => {
      const exp = await expand({ system: NDC, filter });
      expect(exp.contains.map(c => c.code)).toEqual(bla11);
      expect(exp.total).toBe(bla11.length);
      const counted = await expand({ system: NDC, filter }, 0);
      expect(counted.total).toBe(bla11.length);
      const page = await expand({ system: NDC, filter }, 3);
      expect(page.contains.map(c => c.code)).toEqual(bla11.slice(0, 3));
    });
  });
});
