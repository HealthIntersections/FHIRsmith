'use strict';

// RxNorm include filters on sqlite-v2 against main's provider (tx/cs/cs-rxnorm.js), on one small
// RRF fixture, run through the real router. cs-rxnorm.js is gone: its answers on this fixture were
// recorded before it was removed (tests/data/rxnorm-v1-answers.json), and sqlite-v2 is held to them. Main takes `=` and `in` on TTY, STY
// and SAB (any case), on concept and code, and on a relationship (a REL or RELA that RXNREL has,
// from any source) whose values are all CUI:<rxcui> or AUI:<rxaui>. Anything else is a 422
// FILTER_NOT_UNDERSTOOD. A CUI: value follows RxNorm's own concept-level rows. An AUI: value
// main follows over the atom-level rows of every source; sqlite-v2 stores no atom-level rows and
// refuses it with the same 422 (a known difference).

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { importRxNormV2 } = require('../../tx/importers/import-rxnorm-v2.module');
const { rxnormV1 } = require('../helpers/rxnorm-v1-answers');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { buildRrf, registerFactory } = require('../helpers/sqlite-v2-test-helpers');

const RX = 'http://www.nlm.nih.gov/research/umls/rxnorm';
const VERSION = '01012026';
let app, tx, dir, v2;

/** serve RxNorm from this factory only */
const use = (f) => registerFactory(tx, RX, f, { replace: true });

async function expand(filters, { count = 100, inactive, activeOnly } = {}) {
  const include = filters ? { system: RX, filter: filters.map(([property, op, value]) => ({ property, op, value })) } : { system: RX };
  const valueSet = { resourceType: 'ValueSet', status: 'active', compose: Object.assign({ include: [include] }, inactive != null ? { inactive } : {}) };
  const parameter = [{ name: 'valueSet', resource: valueSet }, { name: 'count', valueInteger: count }];
  if (activeOnly != null) parameter.push({ name: 'activeOnly', valueBoolean: activeOnly });
  const res = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter });
  if (res.status !== 200) {
    const issues = (res.body.issue || []).map((i) => [i.severity, i.code, i.details && i.details.text,
      ((i.details && i.details.coding) || []).map((c) => c.code).join(','),
      ((i.extension || []).find((e) => /operationoutcome-message-id/.test(e.url)) || {}).valueString]);
    return { status: res.status, issues };
  }
  return { status: 200, codes: (res.body.expansion.contains || []).map((c) => c.code), total: res.body.expansion.total };
}

/** sqlite-v2's answer, and main's (recorded) */
async function both(filters, opts) {
  use(v2);
  return { v2: await expand(filters, opts), main: rxnormV1('rxnorm-filters', JSON.stringify([filters || null, opts || {}])) };
}

beforeAll(async () => {
  app = await getTestApp();
  tx = getTxModule();
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-rxfilters-'));
  const rrf = path.join(dir, 'rrf');
  buildRrf(rrf, { withArchive: true });
  await importRxNormV2({ source: rrf, dest: path.join(dir, 'rx.db'), version: VERSION, overwrite: true, log: () => {} });
  v2 = await loadSqliteV2Factory(tx.i18n, path.join(dir, 'rx.db'));
  use(v2);
}, 120000);

afterAll(async () => {
  await shutdownTestApp();
  if (v2) v2.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

const ACCEPTED = [
  [['TTY', '=', 'SCD']], [['TTY', 'in', 'SCD,IN']], [['tty', '=', 'IN']], [['STY', '=', 'T200']], [['SAB', '=', 'MMSL']],
  [['SAB', 'in', 'MMSL, MTHSPL']], [['concept', '=', '100']], [['concept', 'in', '100,200']], [['code', '=', '300']],
  [['has_ingredient', '=', 'CUI:200']], [['has_ingredient', 'in', 'CUI:200,CUI:400']], [['RO', '=', 'CUI:200']],
  [['RB', '=', 'CUI:100']], [['tradename_of', '=', 'CUI:100']],
  // a REL or RELA only atom-level rows have, with a CUI value: RxNorm's own rows have none of it
  [['has_active_ingredient', '=', 'CUI:200']], [['SY', '=', 'CUI:300']],
  [['TTY', '=', 'SCD'], ['has_ingredient', '=', 'CUI:200']],
];

const REFUSED = [
  [['TTY', 'regex', 'SC.*']], [['TTY', 'not-in', 'SCD']], [['TTY', 'exists', 'true']], [['STY', 'is-a', 'T200']],
  [['concept', 'is-a', '100']], [['concept', 'descendent-of', '100']], [['concept', 'regex', '1.*']], [['concept', 'not-in', '100']],
  [['display', 'regex', 'drug.*']], [['display', '=', 'ingredient b']],
  [['has_ingredient', '=', '200']], [['has_ingredient', 'in', 'CUI:200,400']], [['has_ingredient', 'exists', 'true']],
  [['has_ingredient', 'not-in', 'CUI:200']], [['has_ingredient', 'regex', 'CUI:.*']], [['RO', '=', '200']],
  [['XX', '=', 'CUI:1']], [['SUPPRESS', '=', 'N']], [['TTY', 'in', ' , ']],
  [['TTY', '=', 'SCD'], ['TTY', 'regex', 'S.*']],
];

// main follows these over the atom-level rows (200); sqlite-v2 refuses them
const AUI = [
  [['has_ingredient', '=', 'AUI:2002']], [['has_ingredient', 'in', 'CUI:400,AUI:2002']], [['has_ingredient', 'in', 'AUI:2002,CUI:400']],
  [['RO', '=', 'AUI:2002']], [['SY', '=', 'AUI:3001']], [['has_active_ingredient', '=', 'AUI:2002']], [['has_ingredient', '=', 'AUI:9999']],
];

const refusal = (filters) => {
  const [property, op, value] = filters[filters.length - 1];
  return { status: 422, issues: [['error', 'not-supported', `The filter "${property} ${op} ${value}" is not understood or supported`, 'vs-invalid', 'FILTER_NOT_UNDERSTOOD']] };
};

describe('sqlite-v2 RxNorm filters, as main', () => {
  test.each(ACCEPTED)('accepted: %j', async (...filters) => {
    const r = await both(filters);
    expect(r.main.status).toBe(200);
    expect(r.v2).toEqual(r.main);
  });

  test.each(REFUSED)('refused: %j', async (...filters) => {
    const r = await both(filters);
    expect(r.main.status).toBe(422);
    expect(r.main.issues.map((i) => i[4])).toContain('FILTER_NOT_UNDERSTOOD');
    expect(r.v2).toEqual(r.main);
  });

  test.each(AUI)('AUI: value, main follows atom-level rows, sqlite-v2 refuses: %j', async (...filters) => {
    const r = await both(filters);
    expect(r.main.status).toBe(200);
    expect(r.v2).toEqual(refusal(filters));
  });

  test.each([
    [{}], [{ count: 2 }], [{ count: 0 }], [{ count: 0, inactive: false }], [{ count: 0, activeOnly: true }], [{ activeOnly: true }], [{ inactive: false }],
  ])('the whole system %j: the same codes, order and total', async (opts) => {
    const r = await both(null, opts);
    expect(r.main.status).toBe(200);
    expect(r.v2).toEqual(r.main);
  });

  test('the whole system: obsolete concepts are counted and listed, archived ones never; RXCUI in text order', async () => {
    const r = await both(null, {});
    expect(r.main.codes).toEqual(['100', '200', '300', '400', '600', '90']);
    expect(r.main.total).toBe(6);
    // obsolete concepts are inactive: without the inactive codes, count=0 doesn't count them (A9)
    expect((await both(null, { count: 0, inactive: false })).main.total).toBe(5);
  });

  test.each([[[['STY', '=', 'T200']]], [[['has_ingredient', '=', 'CUI:200']]], [[['TTY', 'in', 'SCD,SBD']]]])('the filter API (expand.js\'s usual path) %j: the codes of main, in its order', async (filters) => {
    const { OperationContext } = require('../../tx/operation-context');
    const op = new OperationContext('en', tx.i18n);
    const codesOf = async (f) => {
      const p = await f.build(op, []);
      const prep = await p.getPrepContext(true);
      for (const [prop, o, value] of filters) await p.filter(prep, true, prop, o, value);
      const [set] = await p.executeFilters(prep);
      const out = [];
      while (await p.filterMore(prep, set)) out.push(await p.code(await p.filterConcept(prep, set)));
      return out;
    };
    const want = rxnormV1('rxnorm-filters', 'api ' + JSON.stringify(filters));
    expect(want.length).toBeGreaterThan(0);
    expect(want).not.toContain('700');
    expect(await codesOf(v2)).toEqual(want);
  });

  test('the fixture finds something: CUI values, and (main only) AUI values over other sources\' rows', async () => {
    const r = async (f) => (await both([f])).main.codes;
    expect(await r(['has_ingredient', '=', 'CUI:200'])).toEqual(['100']);
    expect(await r(['has_ingredient', '=', 'AUI:2002'])).toEqual(['100']);
    expect(await r(['SY', '=', 'AUI:3001'])).toEqual(['300']);
    expect(await r(['has_active_ingredient', '=', 'AUI:2002'])).toEqual(['300']);
    expect(await r(['has_active_ingredient', '=', 'CUI:200'])).toEqual([]);
  });

  test('a code\'s link (a page\'s list of codes): RxNav, as main gave; none for a code RxNorm hasn\'t', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    use(v2);
    const [found, missing] = await tx.endpoints[0].provider.resolveCodes(new OperationContext('en', tx.i18n), RX, null, ['100', '999999']);
    expect(found.link).toBe('https://mor.nlm.nih.gov/RxNav/search?searchBy=RXCUI&searchTerm=100');
    expect(found.description).toBe('drug a 10 MG Oral Tablet');
    expect(missing).toBeNull();
  });

  test('the default file holds no atom-level rows; the REL and RELA names of every source are catalog rows', () => {
    const Database = require('../../library/sql/better-sqlite3');
    const db = new Database(path.join(dir, 'rx.db'), { readonly: true });
    try {
      expect(db.prepare("SELECT count(*) FROM property WHERE code LIKE 'AUI:%'").pluck().get()).toBe(0);
      expect(db.prepare('SELECT count(*) FROM identifier').pluck().get()).toBe(0);
      const rows = Object.fromEntries(db.prepare('SELECT p.code, p.shape, p.wildcard, (SELECT count(*) FROM link l WHERE l.property_id = p.id) FROM property p').raw().all().map(([c, ...r]) => [c, r]));
      for (const rela of ['has_ingredient', 'has_active_ingredient', 'tradename_of']) expect(rows[rela]).toBeDefined();
      for (const rel of ['RO', 'RB', 'SY']) expect(rows[rel]).toBeDefined();
      // has_active_ingredient: only other sources' atom-level rows have it, so it selects nothing
      expect(rows.has_active_ingredient).toEqual(['link', 1, 0]);
    } finally { db.close(); }
  });
});
