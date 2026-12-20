// The extension tracker's tables are big (on tx.fhir.org: 37,000 extensions, 32,000 profiles,
// 133,000 usages), and its pages and submissions held the event loop for seconds. Nothing it
// does with them may: the rows come from a worker a chunk at a time, the pages go out a piece
// at a time, and submissions are written on a worker's connection.

const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');
const ExtensionTrackerModule = require('../../extension-tracker/extension-tracker');
const { ITERATE_CHUNK } = require('../../library/sql/node-sqlite');

const USAGES = 2500; // more than two chunks
const EXTENSIONS = 4100; // more than two insert batches (and with their types and the usages, under MAX_ITEMS)

function bigSubmission(name, version = '1.0.0') {
  const usage = {};
  for (let i = 0; i < USAGES / 5; i++) {
    usage[`http://example.org/fhir/StructureDefinition/ext-${i}`] = ['Patient', 'Observation', 'Encounter', 'Condition', 'Procedure'];
  }
  return {
    package: name, version, fhirVersion: '4.0.1', profiles: { Patient: [{ url: 'http://example.org/p', title: 'P' }] },
    extensions: Array.from({ length: EXTENSIONS }, (_, i) => ({ url: `http://example.org/fhir/StructureDefinition/ext-${i}`, title: 'E' + i, types: ['string', 'code', 'string'] })),
    usage
  };
}

describe('extension tracker: nothing holds the event loop', () => {
  let dir, app, module;

  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-tracker-loop-'));
    app = express();
    module = new ExtensionTrackerModule({ countRequest() {} });
    jest.spyOn(console, 'log').mockImplementation(() => {});
    await module.initialize({ database: path.join(dir, 'ext.db') }, app);
    await module.ingestData(bigSubmission('big.pkg'));
  });

  afterAll(async () => {
    await module.shutdown();
    jest.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const count = (html, id) => Number(new RegExp(`<span id="${id}">(\\d+)</span>`).exec(html)[1]);
  const rows = (html, id) => {
    const table = html.substring(html.indexOf(`id="${id}"`));
    return (table.substring(0, table.indexOf('</table>')).match(/<tr>/g) || []).length - 1; // less the header row
  };

  test('a submission bigger than a batch is stored whole: every row, each extension with its own types', () => {
    const n = (sql) => module.db.get(sql).n;
    expect(n('SELECT COUNT(*) AS n FROM extensions')).toBe(EXTENSIONS);
    expect(n('SELECT COUNT(*) AS n FROM extension_types')).toBe(EXTENSIONS * 2);
    expect(n('SELECT COUNT(*) AS n FROM usages')).toBe(USAGES);
    expect(n(`SELECT COUNT(*) AS n FROM extension_types et JOIN extensions e ON e.id = et.extension_id
      WHERE e.url = 'http://example.org/fhir/StructureDefinition/ext-4000'`)).toBe(2);
  });

  test.each([
    ['/ext-tracker/usage/packages', 'usagepkg-table', 'usagepkg-table-count', USAGES],
    ['/ext-tracker/usage', 'usage-table', 'usage-table-count', USAGES],
    ['/ext-tracker/extensions/packages', 'extpkg-table', 'extpkg-table-count', EXTENSIONS],
    ['/ext-tracker/extensions', 'ext-table', 'ext-table-count', EXTENSIONS]
  ])('%s: the rows come a chunk at a time, and the page goes out a piece at a time', async (url, table, countId, expected) => {
    module.usageCache = null;
    const all = jest.spyOn(module.readDb, 'all');
    const iterate = jest.spyOn(module.readDb, 'iterate');
    const writes = jest.spyOn(require('http').ServerResponse.prototype, 'write');
    try {
      const res = await request(app).get(url);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/^text\/html; charset=utf-8/);
      expect(count(res.text, countId)).toBe(expected);
      expect(rows(res.text, table)).toBe(expected);
      // the whole page: the template's start and end around the content
      expect(res.text).toMatch(/^<\?xml [^>]*>\s*<html /);
      expect(res.text.trim()).toMatch(/<\/html>$/i);
      expect(res.text).not.toContain('ext-tracker-content');
      // read with iterate, never taken whole
      expect(iterate).toHaveBeenCalled();
      expect(all.mock.calls.every(([sql]) => /DISTINCT resource_type/.test(sql))).toBe(true);
      // written in pieces, at least one a chunk (with a turn of the event loop, or a wait for the
      // connection, after each: writePieces)
      expect(writes.mock.calls.length).toBeGreaterThanOrEqual(Math.ceil(expected / ITERATE_CHUNK));
      expect(Math.max(...writes.mock.calls.map(([chunk]) => chunk.length))).toBeLessThan(ITERATE_CHUNK * 1000);
    } finally {
      all.mockRestore();
      iterate.mockRestore();
      writes.mockRestore();
    }
  });

  test('a package\'s page lists all of it', async () => {
    const res = await request(app).get('/ext-tracker/package/big.pkg');
    expect(res.status).toBe(200);
    expect(res.text).toContain(`Extensions Defined (${EXTENSIONS})`);
    expect(res.text).toContain(`Extension Usage (${USAGES})`);
    expect((res.text.match(/<tr>/g) || []).length).toBeGreaterThanOrEqual(EXTENSIONS + USAGES);
  });

  test('a submission is written on a worker\'s connection, and replacing a package removes its old rows', async () => {
    const tx = jest.spyOn(module.readDb, 'transaction');
    try {
      const small = { package: 'big.pkg', version: '2.0.0', fhirVersion: '4.0.1', profiles: {},
        extensions: [{ url: 'http://example.org/only', types: ['string'] }], usage: { 'http://example.org/only': ['Patient'] } };
      const res = await request(app).post('/ext-tracker').send(small);
      expect(res.status).toBe(200);
      expect(tx).toHaveBeenCalledTimes(1);
    } finally {
      tx.mockRestore();
    }
    const n = (sql) => module.db.get(sql).n;
    expect(n('SELECT COUNT(*) AS n FROM packages')).toBe(1);
    expect(n('SELECT COUNT(*) AS n FROM extensions')).toBe(1);
    expect(n('SELECT COUNT(*) AS n FROM extension_types')).toBe(1);
    expect(n('SELECT COUNT(*) AS n FROM usages')).toBe(1);
    expect(n('SELECT COUNT(*) AS n FROM profiles')).toBe(0);
    // and the pages see it
    expect(count((await request(app).get('/ext-tracker/usage')).text, 'usage-table-count')).toBe(1);
  });

  test('a submission that fails is not half stored', async () => {
    const before = module.db.get('SELECT COUNT(*) AS n FROM usages').n;
    // the transaction's runMany fails at the usages
    const realTransaction = module.readDb.transaction.bind(module.readDb);
    const tx = jest.spyOn(module.readDb, 'transaction').mockImplementationOnce((fn) => realTransaction((t) => fn({
      ...t, runMany: (sql, rows) => (/INSERT INTO usages/.test(sql) ? Promise.reject(new Error('disk full')) : t.runMany(sql, rows))
    })));
    try {
      const res = await request(app).post('/ext-tracker').send(bigSubmission('other.pkg'));
      expect(res.status).toBe(500);
    } finally {
      tx.mockRestore();
    }
    expect(module.db.get('SELECT COUNT(*) AS n FROM packages WHERE package = ?', ['other.pkg']).n).toBe(0);
    expect(module.db.get('SELECT COUNT(*) AS n FROM usages').n).toBe(before);
  });
});
