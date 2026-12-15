'use strict';

// Differential tests for SNOMED CT sqlite-v2 batched ECL refinement evaluation (_v2EvalRefined)
// vs SnomedServices' one-concept-at-a-time fallback loop over data/terminology-cache/sct_test_20250909.db.
// Generates deterministic refinement expressions from the store's own attributes, targets, sources,
// and concrete literals so future changes to either path are verified against each other.

const fs = require('fs');
const path = require('path');
const { openStore, KIND } = require('../../tx/sqlite-v2/store');
const { evaluateEcl, servicesFor } = require('../../tx/sqlite-v2/sct-main-ecl');
const { ECLLexer, ECLParser } = require('../../tx/sct/ecl');

const TEST_DB = path.resolve(__dirname, '../../data/terminology-cache/sct_test_20250909.db');
const HAS_TEST_DB = fs.existsSync(TEST_DB);

/**
 * Evaluate an ECL string through SnomedServices._evalRefined (one-concept-at-a-time fallback
 * over V2View) with _v2EvalRefined disabled, returning sorted concept_ids.
 */
async function evalFallbackIds(store, ecl) {
  const sv = servicesFor({ store }, null);
  sv._v2EvalRefined = null;
  const ast = new ECLParser(new ECLLexer(ecl).tokenize()).parse();
  const ctx = await sv._evalECLNode(ast, null);
  if (ctx.eclWildcard && !(ctx.descendants && ctx.descendants.length)) {
    return store.all().toArray();
  }
  const ids = sv._eclToIndexArray(ctx).map((idx) => sv._v2.idOf(idx));
  ids.sort((a, b) => a - b);
  return ids;
}

/**
 * Deterministically generate refinement expressions from the store's own concept attributes,
 * role-group targets/sources, and concrete literal attributes.
 */
function generateRefinements(store) {
  const attrStats = [];
  for (const [code, def] of store.props) {
    if (def.attribute && def.kind === 'concept' && code !== '116680003') {
      const bm = store.getSet(KIND.hasProp, def.id, 0);
      if (bm && bm.size > 0) attrStats.push({ id: def.id, code, size: bm.size });
    }
  }
  attrStats.sort((a, b) => b.size - a.size || a.code.localeCompare(b.code));
  const topAttrs = attrStats.slice(0, 6);

  const topTargets = (pid, limit = 3) => {
    const rows = store.db.prepare(
      'SELECT target_id, COUNT(*) AS c FROM link WHERE property_id = ? AND active = 1 GROUP BY target_id ORDER BY c DESC, target_id ASC LIMIT ?'
    ).all(pid, limit);
    const cMap = store.conceptRows(rows.map((r) => r.target_id));
    return rows.map((r) => cMap.get(r.target_id)?.code).filter(Boolean);
  };

  const topSources = (pid, limit = 2) => {
    const rows = store.db.prepare(
      'SELECT subject_id, COUNT(*) AS c FROM link WHERE property_id = ? AND active = 1 AND group_id > 0 GROUP BY subject_id ORDER BY c DESC, subject_id ASC LIMIT ?'
    ).all(pid, limit);
    const cMap = store.conceptRows(rows.map((r) => r.subject_id));
    return rows.map((r) => cMap.get(r.subject_id)?.code).filter(Boolean);
  };

  // Pick a deterministic bounded focus with a rich set of descendants (~150-500 concepts)
  let focusCode = null;
  const allIds = store.all().toArray();
  for (const id of allIds) {
    const d = store.loadSets(KIND.descendants, 0, [id]).get(id);
    if (d && d.size >= 150 && d.size <= 500) {
      const row = store.conceptRows([id]).get(id);
      if (row) {
        focusCode = row.code;
        break;
      }
    }
  }

  const exprs = [];
  const add = (ecl) => { if (!exprs.includes(ecl)) exprs.push(ecl); };

  const a0 = topAttrs[0];
  const a1 = topAttrs[1];
  const a2 = topAttrs[2];
  const a3 = topAttrs[3];
  const t0 = topTargets(a0.id, 3);
  const t1 = topTargets(a1.id, 3);
  const t2 = topTargets(a2.id, 2);
  const t3 = topTargets(a3.id, 2);
  const s0 = topSources(a0.id, 2);
  const s1 = topSources(a1.id, 2);

  const foci = ['*'];
  if (focusCode) foci.push(`<< ${focusCode}`);

  // 1. Core =, !=, *, << value, ungrouped and grouped, across both wildcard and bounded focus
  for (const f of foci) {
    add(`${f} : ${a0.code} = ${t0[0]}`);
    add(`${f} : ${a0.code} = << ${t0[0]}`);
    add(`${f} : ${a0.code} != ${t0[0]}`);
    add(`${f} : ${a0.code} != << ${t0[0]}`);
    add(`${f} : ${a0.code} = *`);
    add(`${f} : { ${a0.code} = ${t0[0]} }`);
    add(`${f} : { ${a0.code} != << ${t0[0]} }`);
    add(`${f} : { ${a0.code} = * }`);
    add(`${f} : { ${a0.code} = ${t0[0]} , ${a1.code} = << ${t1[0]} }`);
    add(`${f} : { ${a0.code} = << ${t0[0]} , ${a1.code} != ${t1[0]} }`);
    add(`${f} : { ${a0.code} != << ${t0[0]} , ${a1.code} != << ${t1[0]} }`);

    // 2. Attribute cardinalities: [0..0], [1..1], [2..*], [0..1], [0..*]
    add(`${f} : [0..0] ${a0.code} = ${t0[0]}`);
    add(`${f} : [0..0] ${a0.code} = *`);
    add(`${f} : [1..1] ${a0.code} = << ${t0[0]}`);
    add(`${f} : [1..1] ${a0.code} != << ${t0[0]}`);
    add(`${f} : [2..*] ${a0.code} = *`);
    add(`${f} : [0..1] ${a1.code} = << ${t1[0]}`);
    add(`${f} : { [0..0] ${a0.code} = ${t0[0]} }`);
    add(`${f} : { [1..1] ${a0.code} = << ${t0[0]} }`);
    add(`${f} : { [1..1] ${a0.code} != << ${t0[0]} }`);
    add(`${f} : { [2..*] ${a0.code} = * }`);
    add(`${f} : { [0..*] ${a0.code} = ${t0[0]} }`);
    add(`${f} : { [1..1] ${a0.code} = << ${t0[0]} , [0..0] ${a1.code} = ${t1[0]} }`);

    // 3. Group cardinalities: [0..0], [1..1], [2..*], [1..2]
    add(`${f} : [0..0] { ${a0.code} = ${t0[0]} }`);
    add(`${f} : [1..1] { ${a0.code} = << ${t0[0]} }`);
    add(`${f} : [2..*] { ${a0.code} = * }`);
    add(`${f} : [1..2] { ${a1.code} != << ${t1[0]} }`);
    add(`${f} : [1..2] { * != << ${t0[0]} }`);
    add(`${f} : [2..*] { * = * }`);

    // 4. Wildcard attribute name (*) and wildcard value (*)
    add(`${f} : * = ${t0[0]}`);
    add(`${f} : * = << ${t1[0]}`);
    add(`${f} : * != << ${t0[0]}`);
    add(`${f} : { * = ${t0[0]} }`);
    add(`${f} : { * != << ${t0[0]} }`);
    add(`${f} : { [1..1] * = ${t0[1] || t0[0]} }`);
    add(`${f} : { [2..*] * != ${t1[0]} }`);

    // 5. Reverse attributes (R) — named, wildcard, is-a, =, !=, cardinalities, grouped
    if (s0.length) {
      add(`${f} : R ${a0.code} = ${s0[0]}`);
      add(`${f} : R ${a0.code} != ${s0[0]}`);
      add(`${f} : R ${a0.code} = *`);
      add(`${f} : [0..0] R ${a0.code} = ${s0[0]}`);
      add(`${f} : [1..1] R ${a0.code} = ${s0[0]}`);
      add(`${f} : [2..*] R ${a0.code} = *`);
      add(`${f} : { R ${a0.code} = ${s0[0]} }`);
      add(`${f} : { [1..1] R ${a0.code} != ${s0[0]} }`);
      add(`${f} : R * = ${s0[0]}`);
      add(`${f} : { R * = ${s0[0]} }`);
      add(`${f} : R 116680003 = ${s0[0]}`);
    }
    if (s1.length) {
      add(`${f} : { R ${a1.code} = ${s1[0]} } OR { ${a0.code} = ${t0[1] || t0[0]} }`);
    }

    // 6. Disjunctions (OR at top-level, inside group, and in value) + conjunctions + MINUS
    add(`${f} : ${a0.code} = ${t0[0]} OR ${a1.code} = ${t1[0]}`);
    add(`${f} : { ${a0.code} = ${t0[0]} } OR { ${a1.code} = ${t1[0]} }`);
    add(`${f} : { ${a0.code} = ${t0[0]} OR ${a1.code} = ${t1[0]} }`);
    add(`${f} : { [1..1] ${a0.code} != << ${t0[0]} } OR { ${a2.code} = ${t2[0]} }`);
    add(`${f} : { ${a0.code} = (${t0[0]} OR ${t0[1] || t0[0]}) }`);
    add(`${f} : ${a2.code} = ${t2[0]} , ${a3.code} != ${t3[0]}`);
    add(`${f} : [0..0] { ${a2.code} = ${t2[0]} } OR { ${a3.code} = ${t3[0]} }`);
    add(`(${f} : { ${a0.code} = * }) MINUS (${f} : { ${a0.code} = << ${t0[0]} })`);
    add(`(${f} : ${a0.code} = ${t0[0]} OR ${a1.code} = ${t1[0]}) MINUS (${f} : ${a1.code} = ${t1[0]})`);
  }

  // 7. Concrete literal attributes present in the store (numeric integer, decimal, and string)
  const litProps = [];
  for (const [code, def] of store.props) {
    if (def.attribute && def.kind !== 'concept') litProps.push({ id: def.id, code });
  }
  litProps.sort((a, b) => a.code.localeCompare(b.code));
  if (litProps.length) {
    const litRows = store.literalRows(litProps.map((p) => p.id));
    const byPid = new Map();
    for (const r of litRows) {
      if (!byPid.has(r.property_id)) byPid.set(r.property_id, []);
      byPid.get(r.property_id).push(r);
    }
    const groupedNum = [];
    const ungroupedNum = [];
    const strAttrs = [];
    for (const lp of litProps) {
      const rows = byPid.get(lp.id) || [];
      if (!rows.length) continue;
      const sample = rows[0];
      if (typeof sample.value === 'number') {
        if (rows.some((r) => r.group_id > 0)) groupedNum.push({ code: lp.code, val: sample.value });
        else ungroupedNum.push({ code: lp.code, val: sample.value });
      } else {
        strAttrs.push({ code: lp.code, val: String(sample.value).replace(/^"(.*)"$/, '$1') });
      }
    }

    for (const { code, val } of ungroupedNum.slice(0, 3)) {
      add(`* : ${code} = #${val}`);
      add(`* : ${code} != #${val}`);
      add(`* : ${code} >= #${val}`);
      add(`* : ${code} > #${val}`);
      add(`* : ${code} <= #${val}`);
      add(`* : ${code} < #${val}`);
      add(`* : [0..0] ${code} = #${val}`);
      add(`* : [1..1] ${code} >= #${val}`);
    }
    for (const { code, val } of groupedNum.slice(0, 2)) {
      add(`* : { ${code} = #${val} }`);
      add(`* : { ${code} != #${val} }`);
      add(`* : { ${code} >= #${val} }`);
      add(`* : { ${code} < #${val} }`);
      add(`* : { [1..1] ${code} = #${val} }`);
      add(`* : [0..0] { ${code} = #${val} }`);
      add(`* : [1..1] { ${code} >= #${val} }`);
    }
    if (groupedNum.length >= 2) {
      add(`* : { ${groupedNum[0].code} = #${groupedNum[0].val} } OR { ${groupedNum[1].code} = #${groupedNum[1].val} }`);
      add(`* : { ${groupedNum[0].code} = #${groupedNum[0].val} , ${groupedNum[1].code} >= #0 }`);
      add(`(* : { ${groupedNum[0].code} >= #0 }) MINUS (* : { ${groupedNum[0].code} > #${groupedNum[0].val} })`);
    }
    for (const { code, val } of strAttrs.slice(0, 2)) {
      const esc = val.replace(/"/g, '\\"');
      add(`* : ${code} = "${esc}"`);
      add(`* : ${code} != "${esc}"`);
      add(`* : [0..0] ${code} = "${esc}"`);
      add(`* : * = "${esc}"`);
    }
    if (ungroupedNum.length) {
      add(`* : * = #${ungroupedNum[0].val}`);
      add(`* : * >= #${ungroupedNum[0].val}`);
    }
  }

  return exprs;
}

const describeIf = HAS_TEST_DB ? describe : describe.skip;

describeIf('SNOMED sqlite-v2 batched _v2EvalRefined vs fallback differential parity (sct_test_20250909.db)', () => {
  let store;

  beforeAll(() => {
    store = openStore(TEST_DB);
  });

  afterAll(() => {
    if (store) store.close();
  });

  test('all generated refinement expressions match one-concept-at-a-time fallback identically', async () => {
    const exprs = generateRefinements(store);
    expect(exprs.length).toBeGreaterThanOrEqual(100);

    let nonEmpty = 0;
    const mismatches = [];

    for (const ecl of exprs) {
      const v2Ids = (await evaluateEcl(store, ecl, null)).toArray();
      const fbIds = await evalFallbackIds(store, ecl);
      if (v2Ids.length > 0) nonEmpty++;

      let same = v2Ids.length === fbIds.length;
      if (same) {
        for (let i = 0; i < v2Ids.length; i++) {
          if (v2Ids[i] !== fbIds[i]) {
            same = false;
            break;
          }
        }
      }
      if (!same) {
        mismatches.push({ ecl, v2Count: v2Ids.length, fbCount: fbIds.length });
      }
    }

    expect(mismatches).toEqual([]);
    expect(nonEmpty).toBeGreaterThanOrEqual(Math.floor(exprs.length * 0.5));
  }, 60000);
});
