'use strict';

/**
 * Differential tests for fast SNOMED ECL wildcard hierarchy operators
 * (< *, <! *, > *, >! *, << *, >> *, <<! *, >>! *, !!> *, !!< *) in
 * tx/sqlite-v2/sct-main-ecl.js and tx/sqlite-v2/store.js.
 *
 * Verifies 0 membership and rank-ordering diffs against:
 *   1. Direct SQL queries over main.link
 *   2. The native sqlite-v2 ECL compiler (Engine + Compiler)
 *   3. store.systemOrder() rank ordering (covering both linear-scan and rank-sort paths)
 */

const fs = require('fs');
const path = require('path');
const { RoaringBitmap32 } = require('roaring-js');
const { openStore } = require('../../tx/sqlite-v2/store');
const { evaluateEcl, servicesFor, resolveMainEcl, keptResults } = require('../../tx/sqlite-v2/sct-main-ecl');
const { OperationContext } = require('../../tx/operation-context');
const { Languages } = require('../../library/i18n/languages');
const { Engine } = require('../../tx/sqlite-v2/engine/engine');
const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

const SCT_TEST_DB = path.join(__dirname, '..', '..', 'data', 'terminology-cache', 'sct_test_20250909.db');

const WILDCARD_EXPRS = [
  '< *',
  '<! *',
  '> *',
  '>! *',
  '<< *',
  '>> *',
  '<<! *',
  '>>! *',
  '!!> *',
  '!!< *'
];

describe('sqlite-v2 SNOMED ECL wildcard hierarchy bitsets', () => {
  let store;
  let engine;
  let tempDir = null;

  beforeAll(async () => {
    let dbPath = SCT_TEST_DB;
    if (!fs.existsSync(dbPath)) {
      tempDir = tmpDir('sqlite-v2-ecl-wildcard-');
      dbPath = await importSnomedTestEdition(tempDir);
    }
    store = openStore(dbPath);
    engine = new Engine(store, { order: store.systemOrder() });
  }, 180000);

  afterAll(() => {
    keptResults.clear();
    if (store) store.close();
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
  });

  test('store.hierarchyHasParent() and store.hierarchyHasChild() match direct SQL over main.link with 0 diffs', () => {
    const hid = store.hierarchy.id;
    const sqlHasParent = new RoaringBitmap32(
      store.db.prepare('SELECT DISTINCT subject_id FROM main.link WHERE property_id = ? AND active = 1').pluck().all(hid)
    );
    const sqlHasChild = new RoaringBitmap32(
      store.db.prepare('SELECT DISTINCT target_id FROM main.link WHERE property_id = ? AND active = 1 AND group_id = 0').pluck().all(hid)
    );

    const bmParent = store.hierarchyHasParent();
    const bmChild = store.hierarchyHasChild();

    expect(bmParent.size).toBeGreaterThan(0);
    expect(bmChild.size).toBeGreaterThan(0);
    expect(RoaringBitmap32.xor(bmParent, sqlHasParent).size).toBe(0);
    expect(RoaringBitmap32.xor(bmChild, sqlHasChild).size).toBe(0);
  });

  test.each(WILDCARD_EXPRS)('%s matches native sqlite-v2 ECL compiler membership and systemOrder identically', async (expr) => {
    keptResults.clear();
    const entry = await resolveMainEcl(store, expr);
    const ast = new ECLParser(new ECLLexer(expr).tokenize()).parse();
    const compiled = new Compiler({ store, grammar: {} }).eclNode(ast);
    const nativeBm = await engine.evaluateAsync(compiled);

    expect(RoaringBitmap32.xor(entry.bm, nativeBm).size).toBe(0);
    if (entry.order) {
      const sysOrder = store.systemOrder();
      const expectedOrder = sysOrder
        ? Array.from(sysOrder.ids).filter((id) => nativeBm.has(id))
        : nativeBm.toArray();
      expect(Array.from(entry.order)).toEqual(expectedOrder);
    }
  });

  test('compound expressions combining < *, > *, <! *, >! *, !!> *, !!< * match native compiler with 0 diffs', async () => {
    const compounds = [
      '(< *) MINUS (> *)',
      '(> *) AND (< *)',
      '(<! *) MINUS (>! *)',
      '(!!> *) OR (!!< *)',
      '(< *) AND << 138875005',
      '(> *) MINUS << 138875005'
    ];
    for (const expr of compounds) {
      const mainBm = await evaluateEcl(store, expr);
      const ast = new ECLParser(new ECLLexer(expr).tokenize()).parse();
      const compiled = new Compiler({ store, grammar: {} }).eclNode(ast);
      const nativeBm = await engine.evaluateAsync(compiled);
      expect(RoaringBitmap32.xor(mainBm, nativeBm).size).toBe(0);
    }
  });

  test('enforces opContext deadCheck/abandonment across wildcard hierarchy operators and _eclEnumerateAllConcepts', async () => {
    for (const expr of ['< *', '> *', '<< *', '!!> *', '!!< *']) {
      for (const mode of ['timeout', 'abandoned']) {
        const ctx = new OperationContext(new Languages(), null, `wildcard-${mode}`, 20);
        if (mode === 'abandoned') {
          ctx.markClientGone();
        } else {
          ctx.timeLimit = -1;
          OperationContext._checkCounter = 1000;
        }
        await expect(evaluateEcl(store, expr, ctx)).rejects.toMatchObject({
          cause: 'too-costly',
          statusCode: 422
        });
      }
    }

    const enumCtx = new OperationContext(new Languages(), null, 'enum-timeout', 20);
    enumCtx.timeLimit = -1;
    OperationContext._checkCounter = 1000;
    const sv = servicesFor({ store }, enumCtx);
    expect(() => sv._eclEnumerateAllConcepts(enumCtx)).toThrow();
  });
});
