'use strict';

// Version matching through a real request (check-system-version on $expand): meta version.match
// (exact by default, or prefix); a file without meta version matches by the versionAlgorithm its
// stored CodeSystem resource declares, else exactly (no guess from the version string).

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

let app, tx, dir;
const factories = [];
const FILES = {
  'http://example.org/v-none': {},
  'http://example.org/v-prefix': { version: { match: 'prefix' } },
  'http://example.org/v-resource': { resource: { resourceType: 'CodeSystem', versionAlgorithmString: 'semver' } },
};

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-ver-'));
  app = await getTestApp();
  tx = getTxModule();
  let k = 0;
  for (const [uri, o] of Object.entries(FILES)) {
    const file = path.join(dir, `f${++k}.db`);
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri, version: '1.2.3', name: 'V', ...(o.resource ? { resource: o.resource } : {}) });
    b.concept('A', { display: 'a' });
    if (o.version) b.reading({ meta: { version: o.version } });
    b.finish();
    const f = await loadSqliteV2Factory(tx.i18n, file);
    factories.push(f);
    const p = tx.endpoints[0].provider;
    p.codeSystemFactories.set(uri, f);
    p.codeSystemFactories.set(uri + '|1.2.3', f);
  }
}, 60000);

afterAll(async () => {
  for (const f of factories) f.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function status(uri, criteria) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  const res = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter: [
    { name: 'valueSet', resource: { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: uri }] } } },
    { name: 'check-system-version', valueCanonical: `${uri}|${criteria}` }] });
  return res.status;
}

test('no versionAlgorithm in the file or its resource: only the exact version matches', async () => {
  const u = 'http://example.org/v-none';
  expect(await status(u, '1.2.3')).toBe(200);
  expect(await status(u, '1.2')).toBe(400);
  expect(await status(u, '1.2.x')).toBe(400);
});

test('versionAlgorithm semver from the stored resource: wildcards match', async () => {
  const u = 'http://example.org/v-resource';
  expect(await status(u, '1.2.3')).toBe(200);
  expect(await status(u, '1.2.x')).toBe(200);
  expect(await status(u, '1.3.x')).toBe(400);
});

test('meta version.match prefix: a start of the version matches', async () => {
  const u = 'http://example.org/v-prefix';
  expect(await status(u, '1.2.3')).toBe(200);
  expect(await status(u, '1.2')).toBe(200);
  expect(await status(u, '1.3')).toBe(400);
});

// a file that states semver itself (the earlier behaviour.versionAlgorithm): meta version has no such
// value yet (waits on the spec, section 4.5)
test.todo('a file that states semver version matching in meta version');
