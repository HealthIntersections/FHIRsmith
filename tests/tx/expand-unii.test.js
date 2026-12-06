/**
 * $expand of the whole of UNII: the total is the number of UNII codes, with or without count,
 * and the codes can be listed (#487)
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { UniiServicesFactory } = require('../../tx/cs/cs-unii');
const { UniiDataMigrator } = require('../../tx/importers/import-unii.module');
const { SqliteDatabase } = require('../../library/sql/node-sqlite');

const UNII = 'http://fdasis.nlm.nih.gov';

describe('$expand of the whole of UNII (#487)', () => {
  let app;
  let factory;
  let factories;
  let had;
  let before;
  let dir;
  let codeCount;

  beforeAll(async () => {
    app = await getTestApp();
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unii-expand-'));
    const dbFile = path.join(dir, 'unii.db');
    await new UniiDataMigrator().migrate(path.join(__dirname, '..', 'data', 'unii-source-testing.txt'), dbFile, '20250702', false);
    const db = new SqliteDatabase(dbFile, { readOnly: true });
    try {
      codeCount = db.get('SELECT COUNT(*) as count FROM Unii').count;
    } finally {
      db.close();
    }
    factory = new UniiServicesFactory(getTxModule().i18n, dbFile);
    await factory.load();
    factories = getTxModule().endpoints[0].provider.codeSystemFactories;
    had = factories.has(UNII);
    before = factories.get(UNII);
    factories.set(UNII, factory);
  }, 120000);

  afterAll(async () => {
    if (factories) {
      if (had) {
        factories.set(UNII, before);
      } else {
        factories.delete(UNII);
      }
    }
    if (factory) {
      await factory.close();
    }
    await shutdownTestApp();
  });

  async function expand(count) {
    const parameter = [{ name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active',
      compose: { include: [{ system: UNII }] } } }];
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

  test('the test data has codes', () => {
    expect(codeCount).toBeGreaterThan(10);
  });

  test('count=0: the total is the number of codes', async () => {
    const exp = await expand(0);
    expect(exp.total).toBe(codeCount);
    expect(exp.contains).toBeUndefined();
  });

  test('no count: all the codes, and the total', async () => {
    const exp = await expand();
    expect(exp.total).toBe(codeCount);
    expect(exp.contains.length).toBe(codeCount);
    expect(new Set(exp.contains.map(c => c.code)).size).toBe(codeCount);
    expect(exp.contains.every(c => c.system === UNII && c.display)).toBe(true);
  });

  test('count=10: a page of 10, and the same total', async () => {
    const exp = await expand(10);
    expect(exp.total).toBe(codeCount);
    expect(exp.contains.length).toBe(10);
  });
});
