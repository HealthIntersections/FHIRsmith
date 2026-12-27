'use strict';

// SNOMED CT ECL on sqlite-v2: the ways an expression can hold the event loop, or cost far more than
// its answer is worth, found by reviewing the evaluators against full editions (2026-12; the
// figures in the comments are for the International and US editions on a developer's machine -
// tx.fhir.org is several times slower). The test edition (tx/data/snomed, 2,286 concepts) is too
// small for a stall to show as time, so these tests check how the work is done: in pieces, with
// pauses, for the rows that matter - and that the answers are what the plain way gives.
// tests/tx/sqlite-v2-ecl-stall-probe.test.js measures the stalls themselves on a full edition.

const fs = require('fs');
const { RoaringBitmap32 } = require('roaring-js');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { KIND } = require('../../tx/sqlite-v2/store');
const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
const { Engine } = require('../../tx/sqlite-v2/engine/engine');
const { Evaluator, descScanPlan, limits } = require('../../tx/sqlite-v2/engine/evaluate');
const { evaluateEcl } = require('../../tx/sqlite-v2/sct-main-ecl');
const { setCache } = require('../../tx/sqlite-v2/set-cache');
const { ECLLexer, ECLParser, wildTermMatcher } = require('../../tx/sct/ecl');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');

let dir, i18n, factory, store;
// two clinical findings of the test edition (the first two below 404684003, by id), as codes
let FINDING, FINDING2;

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-ecl-stalls-');
  i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
  factory = await loadSqliteV2Factory(i18n, await importSnomedTestEdition(dir));
  store = factory.store;
  [FINDING, FINDING2] = store.codesOf(store.getSet(KIND.descendants, 0, store.idOf('404684003')).toArray().slice(0, 2)).map(String);
}, 180000);

afterAll(() => {
  if (store) store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

afterEach(() => {
  jest.restoreAllMocks();
});

const newOp = () => new OperationContext('en', i18n, 'ecl-stalls', 30);

/** the codes an ECL filter selects (an expansion), sorted; `op` to watch or limit the request */
async function ecl(text, op = newOp()) {
  const p = await factory.build(op, []);
  const prep = await p.getPrepContext(true, null);
  await p.filter(prep, true, 'constraint', '=', text);
  const sets = await p.executeFilters(prep);
  const out = [];
  while (await p.filterMore(prep, sets[0])) out.push(await p.code(await p.filterConcept(prep, sets[0])));
  return out.sort();
}

/** is the code in the ECL's set, asked as $validate-code asks (a filter not for iteration, then filterLocate) */
async function member(text, code, op = newOp()) {
  const p = await factory.build(op, []);
  const prep = await p.getPrepContext(false, null);
  await p.filter(prep, false, 'constraint', '=', text);
  const sets = await p.executeFilters(prep);
  const r = await p.filterLocate(prep, sets[0], code);
  return !!r && typeof r === 'object';
}

const codes = (ids) => store.codesOf([...ids]).map(String).sort();
const id = (code) => store.idOf(code);
const descendantsOrSelf = (code) => {
  const b = store.getSet(KIND.descendants, 0, id(code)).clone();
  b.add(id(code));
  return b;
};

// ---- $validate-code: a membership check ----------------------------------------------------------

// A membership check ran the engine straight through (Engine.contains), without the request's
// pauses, its time limit or its ECL time limit. A probe is quick where every part of the
// expression can be asked about one concept; a part that can't (a hierarchy operator on a set,
// cardinality, a history supplement, ^ of an expression) is worked out whole: `>> (<< 404684003)`
// held the event loop for 4.7 s, for each code validated.
describe('membership checks ($validate-code) pause and are limited', () => {
  const WHOLE = ['>> (<< 404684003)', '< (< 138875005)', '!!> (<< 404684003)', '* : [1..3] 363698007 = << 123037004', '(<< 404684003) {{ + HISTORY-MAX }}'];

  test('the engine is not run straight through, and the answers are the expansion\'s', async () => {
    const sync = jest.spyOn(Engine.prototype, 'contains');
    for (const text of WHOLE) {
      const all = await ecl(text);
      for (const code of [FINDING, '138875005', '404684003', '123037004']) {
        expect([text, code, await member(text, code)]).toEqual([text, code, all.includes(code)]);
      }
    }
    expect(sync).not.toHaveBeenCalled();
  });

  test('a check that has to work a set out pauses as an expansion does', async () => {
    const op = newOp();
    const pause = jest.spyOn(op, 'checkAndYield');
    expect(await member('< (< 138875005)', FINDING, op)).toBe(true);
    expect(pause.mock.calls.length).toBeGreaterThan(0);
  });

  test('a request out of time, or whose client has gone, stops in the check: 422 too-costly', async () => {
    for (const mode of ['timeout', 'abandoned']) {
      const op = newOp();
      const p = await factory.build(op, []);
      const prep = await p.getPrepContext(false, null);
      await p.filter(prep, false, 'constraint', '=', '< (< 138875005)');
      const sets = await p.executeFilters(prep);
      if (mode === 'abandoned') op.markClientGone();
      else {
        op.timeLimit = -1;
        OperationContext._checkCounter = 1000;
      }
      await expect(p.filterLocate(prep, sets[0], FINDING)).rejects.toMatchObject(mode === 'timeout' ? { cause: 'too-costly', statusCode: 422 } : {});
    }
  });
});

// ---- hierarchy operators on a set ---------------------------------------------------------------

describe('hierarchy operators on a set are worked out in pieces', () => {
  // !!> and !!< read the descendants of every member in one statement, and kept them all for the
  // rest of the evaluation: !!> (<< 404684003) was one piece of 160 ms and 135 MB
  test('!!> and !!<: the members\' descendants are read a chunk at a time, and the answer is the definition\'s', async () => {
    const load = jest.spyOn(store, 'loadSets');
    const set = descendantsOrSelf('138875005');
    expect(set.size).toBeGreaterThan(2 * limits.HIER_CHUNK);
    const top = await ecl('!!> (<< 138875005)');
    const bottom = await ecl('!!< (<< 138875005)');
    const asked = load.mock.calls.filter((c) => c[0] === KIND.descendants).map((c) => c[2].length);
    expect(Math.max(...asked)).toBeLessThanOrEqual(limits.HIER_CHUNK);
    // the definition: no ancestor (top) / no descendant (bottom) that is a member
    const wantTop = [];
    const wantBottom = [];
    for (const c of set) {
      if (!store.getSet(KIND.descendants, 0, c).intersects(set)) wantBottom.push(c);
      if (!store.ancestorsOf(c).some((a) => set.has(a))) wantTop.push(c);
    }
    expect(top).toEqual(codes(wantTop));
    expect(bottom).toEqual(codes(wantBottom));
  });

  // the ancestors of a set were a walk up from each member: >> (<< 404684003), 129,000 walks, 4.7 s
  test('> and >> of a big set: the ancestors a level at a time, the same as a walk from each', async () => {
    const walk = jest.spyOn(store, 'ancestorsOf');
    const set = descendantsOrSelf('404684003');
    expect(set.size).toBeGreaterThan(limits.ANC_WALK_MAX);
    const got = await ecl('> (<< 404684003)');
    const gotSelf = await ecl('>> (<< 404684003)');
    expect(walk).not.toHaveBeenCalled();
    walk.mockRestore();
    const want = new RoaringBitmap32();
    for (const c of set) for (const a of store.ancestorsOf(c)) want.add(a);
    expect(got).toEqual(codes(want));
    expect(gotSelf).toEqual(codes(RoaringBitmap32.or(want, set)));
    // a small set is still a walk from each
    expect(await ecl(`> (${FINDING} OR ${FINDING2})`)).toEqual(codes(new Set([...store.ancestorsOf(id(FINDING)), ...store.ancestorsOf(id(FINDING2))])));
  });

  test('< and << of a big set: sets read a chunk at a time', async () => {
    const load = jest.spyOn(store, 'loadSets');
    const got = await ecl('< (< 138875005)');
    const asked = load.mock.calls.filter((c) => c[0] === KIND.descendants).map((c) => c[2].length);
    expect(Math.max(...asked)).toBeLessThanOrEqual(limits.HIER_CHUNK);
    // every concept with an ancestor that is itself below the root
    const below = store.getSet(KIND.descendants, 0, id('138875005'));
    const want = [];
    for (const c of below) if (store.ancestorsOf(c).some((a) => below.has(a))) want.push(c);
    expect(got).toEqual(codes(want));
  });
});

// ---- ^ (expression) -----------------------------------------------------------------------------

// ^ (<< 138875005) asked for the members of every concept in one statement of 380,000 keys (0.9 s in
// one piece), and kept an empty set for each concept that isn't a reference set
describe('^ of an expression asks only the reference sets', () => {
  test('the concepts that are not reference sets are not looked up, or kept as empty sets', async () => {
    setCache.clear();
    const load = jest.spyOn(store, 'loadSets');
    const got = await ecl('^ (<< 138875005)');
    const asked = load.mock.calls.filter((c) => c[0] === KIND.refset).flatMap((c) => c[2]);
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.every((r) => store.relations.has(r))).toBe(true);
    expect(setCache.size).toBeLessThan(500);
    // the union of each reference set's members
    const want = new RoaringBitmap32();
    const refsets = descendantsOrSelf('138875005');
    for (const r of store.relations.keys()) {
      if (refsets.has(r) && !store.isDescriptionRefset(r)) want.orInPlace(store.getSet(KIND.refset, 0, r));
    }
    expect(got).toEqual(codes(want));
    expect(await member('^ (<< 138875005)', codes(want)[0])).toBe(true);
  });
});

// ---- refinements --------------------------------------------------------------------------------

describe('refinements', () => {
  // `<< 138875005 = *` (an attribute name that is a set of concepts) read the row of every concept
  // in the edition while compiling, where nothing pauses: 0.3 s for each compile of the expression
  test('an attribute name `<< X` asks the attributes, not X\'s descendants, while compiling', async () => {
    const rows = jest.spyOn(store, 'conceptRows');
    const c = new Compiler({ store, grammar: factory.grammarRules || {} });
    const name = (text) => new ECLParser(new ECLLexer(text + ' = *').tokenize()).parse().refinement.name;
    const ast = new ECLParser(new ECLLexer('* : << 138875005 = *').tokenize()).parse();
    const got = c.eclAttrIds(ast.refinement.name).sort((a, b) => a - b);
    expect(rows).not.toHaveBeenCalled();
    rows.mockRestore();
    // as it was: the refinable properties among the rows of the concept and its descendants
    const old = (code, self) => {
      const ids = store.getSet(KIND.descendants, 0, id(code)).toArray();
      if (self) ids.push(id(code));
      const out = new Set();
      for (const r of store.conceptRows(ids).values()) {
        const p = store.props.get(r.code);
        if (p && p.refinable) out.add(p.id);
      }
      if (self && store.hierarchy && store.hierarchy.code === code) out.add(store.hierarchy.id);
      return [...out].sort((a, b) => a - b);
    };
    expect(got).toEqual(old('138875005', true));
    expect(got.length).toBeGreaterThan(10);
    for (const [text, code, self] of [['* : < 246061005', '246061005', false], ['* : << 363698007', '363698007', true], ['* : << 116680003', '116680003', true], ['* : < 116680003', '116680003', false]]) {
      expect([text, c.eclAttrIds(name(text)).sort((a, b) => a - b)]).toEqual([text, old(code, self)]);
    }
  });

  // `363698007 != << 123037004` asked for the stored sets of every concept that isn't a body
  // structure (340,000, 500 a statement), keeping an empty set for each; and `* : * = << 123037004`
  // was refused as too costly, 35,000 values of 180 attributes
  // (this edition's concepts are few enough that the planner probes the candidates' links rather
  // than reading the value sets; a full edition's are not: the value sets are read here, as there)
  test('many values: each attribute is asked for the values it has', () => {
    const fs363 = store.props.get('363698007');
    const keys = store.propValues(fs363.id).length;
    const load = jest.spyOn(store, 'loadSets');
    const node = { t: 'propIn', pids: [fs363.id], values: { t: 'minus', a: { t: 'all' }, b: { t: 'ids', ids: [id('404684003')] } } };
    const got = new Evaluator(store).mat(node);
    const asked = load.mock.calls.filter((c) => c[0] === KIND.prop && c[1] === fs363.id).reduce((n, c) => n + c[2].length, 0);
    expect(store.conceptCount - 1).toBeGreaterThan(limits.PROPIN_NARROW);
    expect(asked).toBeLessThanOrEqual(keys);
    // the concepts with a finding site that isn't 404684003 (every one that has a finding site)
    const want = new Set();
    for (const r of store.linksFrom(store.all().toArray(), new Set([fs363.id]), true)) if (r.t !== id('404684003')) want.add(r.s);
    expect(codes(got)).toEqual(codes(want));
  });

  test('any attribute with a value in a big set is counted by the values the attributes have, not refused as too costly', () => {
    const { settings } = require('../../tx/sqlite-v2/settings');
    const pids = [...store.props.values()].filter((p) => p.wildcard || (p.isHierarchy && p.refinable)).map((p) => p.id);
    const values = descendantsOrSelf('138875005');
    const node = { t: 'propIn', pids, values: { t: 'self', id: id('138875005'), of: { t: 'set', kind: KIND.descendants, pid: 0, value: id('138875005') } } };
    const saved = settings.maxScanRows;
    // (every value of every attribute would be 2,276 x 65: more than this; the values they have, fewer)
    settings.maxScanRows = 20000;
    let got;
    try {
      expect(values.size * pids.length).toBeGreaterThan(settings.maxScanRows);
      got = new Evaluator(store).mat(node);
    } finally {
      settings.maxScanRows = saved;
    }
    const want = new Set();
    for (const r of store.linksFrom(store.all().toArray(), new Set(pids), true)) if (values.has(r.t)) want.add(r.s);
    expect(codes(got)).toEqual(codes(want));
    expect(got.size).toBeGreaterThan(1000);
  });
});

// ---- description filters ------------------------------------------------------------------------

describe('description filters with many terms', () => {
  const two = (n) => Array.from({ length: n }, (_, i) => String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + (Math.floor(i / 26) % 26)));

  // a list of 1,000 two-letter terms became an SQL expression 1,000 ORs deep, which SQLite refuses:
  // "Expression tree is too large (maximum depth 1000)", a 500
  test('1,000 short terms is not an SQL error, and finds what each term finds', async () => {
    const terms = two(1000);
    const got = await ecl('* {{ term = (' + terms.map((t) => '"' + t + '"').join(' ') + ') }}');
    for (const t of ['he', 'my', 'zq']) {
      const one = await ecl('* {{ term = "' + t + '" }}');
      expect(one.every((c) => got.includes(c))).toBe(true);
    }
    expect(got.length).toBeGreaterThan(100);
    const wild = await ecl('* {{ term = (' + terms.slice(0, 500).map((t) => 'wild:"*' + t + '*"').join(' ') + ') }}');
    expect(wild.length).toBeGreaterThan(100);
  });

  test('the SQL scan is not planned for more terms than SQL can take', () => {
    const filter = (n) => [{ field: 'term', neg: false, matchers: two(n).map((t) => wildTermMatcher('*' + t + '*')) }];
    expect(descScanPlan(filter(8), store.uses)).not.toBeNull();
    expect(descScanPlan(filter(limits.DESC_SQL_TERMS), store.uses)).not.toBeNull();
    expect(descScanPlan(filter(limits.DESC_SQL_TERMS + 1), store.uses)).toBeNull();
  });

  // each description is tested against each term: 1,000 concepts' descriptions against 900 terms
  // was one piece of 1 s, with a pause only after it
  test('the pauses follow the tests made, not only the concepts read', async () => {
    const pauses = async (text) => {
      const op = newOp();
      const pause = jest.spyOn(op, 'checkAndYield');
      await ecl(text, op);
      return pause.mock.calls.length;
    };
    const few = await pauses('<< 404684003 {{ term = ("zq" "zx") }}');
    // (terms no description has: every description is tested against every term)
    const many = await pauses('<< 404684003 {{ term = (' + Array.from({ length: 1000 }, (_, i) => '"zq' + i + 'x"').join(' ') + ') }}');
    expect(many).toBeGreaterThan(few + 20);
  });

  test('a match: term and a wild: term test a description split, or lowered, once: the same answers', () => {
    const { Compiler: C } = require('../../tx/sqlite-v2/engine/compile');
    const c = new C({ store, grammar: {} });
    const node = c.eclDescriptionFilter([{ field: 'term', operator: '=', valueType: 'term', values: [{ kind: 'match', value: 'heart att' }, { kind: 'wild', value: '*Fract*femur*' }] }]);
    const [match, wild] = node.filters[0].matchers;
    for (const t of ['Heart attack', 'Attack of the heart', 'Heartburn', 'heart', 'Fracture of femur', 'fracture of neck of FEMUR (disorder)', 'Femur fracture']) {
      expect([t, match.testWords(match.termWords(t))]).toEqual([t, match(t)]);
      expect([t, wild.testLower(t.toLowerCase())]).toEqual([t, wild(t)]);
    }
    expect(match('Heart attack')).toBe(true);
    expect(match('Heartburn')).toBe(false);
    expect(wild('Fracture of neck of FEMUR (disorder)')).toBe(true);
    expect(wild('Femur fracture')).toBe(false);
  });
});

// ---- member filters -----------------------------------------------------------------------------

// = and != against a list were compared a value at a time (localeCompare), for every row: a list
// of 1,000 values SQL can't choose rows by (not ASCII, or numbers) was 300-500 ms a piece, and
// 10 s in all on the US edition's ICD-10-CM map
describe('member filters: a list of values is looked up', () => {
  const R = '723561005'; // the MRCM attribute domain reference set: attributeCardinality is a string column

  test('= and != against a list give what the values give one by one', async () => {
    const values = ['0..*', '0..1', '1..1', '1..*', 'é', '7'];
    const each = {};
    for (const v of values) each[v] = await ecl(`^ ${R} {{ M attributeCardinality = "${v}" }}`);
    expect(Object.values(each).some((l) => l.length > 0)).toBe(true);
    const list = values.map((v) => '"' + v + '"').join(' ');
    const any = [...new Set(Object.values(each).flat())].sort();
    expect(await ecl(`^ ${R} {{ M attributeCardinality = (${list}) }}`)).toEqual(any);
    // != a list: a row with a value that is none of them
    const others = await ecl(`^ ${R} {{ M attributeCardinality != (${list}) }}`);
    const rid = id(R);
    const col = store.refsetDef(rid).names.map((n) => String(n).toLowerCase()).indexOf('attributecardinality');
    const want = new Set();
    for (const r of store.refsetMemberRows(rid, null, { raw: true })) if (!values.includes(String(r.f[col]))) want.add(r.concept_id);
    expect(others).toEqual(codes(want));
  });

  test('1,000 values that SQL cannot choose rows by: one lookup a row, not 1,000 comparisons', async () => {
    const compare = jest.spyOn(String.prototype, 'localeCompare');
    const list = Array.from({ length: 1000 }, (_, i) => '"é' + i + '"').join(' ');
    expect(await ecl(`^ ${R} {{ M attributeCardinality = (${list}) }}`)).toEqual([]);
    const all = await ecl(`^ ${R}`);
    expect(await ecl(`^ ${R} {{ M attributeCardinality != (${list}) }}`)).toEqual(all);
    expect(compare.mock.calls.length).toBeLessThan(1000);
  });
});

// ---- ECL that main's evaluator answers (sct-main-ecl.js) ------------------------------------------

describe('ECL evaluated by main\'s ECL over the file', () => {
  // an expression the engine doesn't evaluate goes to main's evaluator whole: here a role group
  // with a cardinality on its attribute
  const UNSUPPORTED = '(< 404684003 : { [1..1] 363698007 = << 123037004 })';

  // a compound of big sets works each side out and combines them with no loop that pauses: a chain
  // of 60 `<< 138875005` held the event loop for 4 s, and a longer one for all of the ECL time limit
  test('a chain of compounds gives the event loop a turn at each node, and before each is combined', async () => {
    const op = newOp();
    const places = [];
    jest.spyOn(op, 'checkAndYield').mockImplementation(async (place) => { places.push(place); });
    const chain = '(' + Array.from({ length: 20 }, () => '<< 138875005').join(' AND ') + ') AND ' + UNSUPPORTED;
    const got = await evaluateEcl(store, chain, op);
    expect(places.filter((p) => p === 'ecl:evalNode').length).toBeGreaterThanOrEqual(20);
    expect(places.filter((p) => p === 'ecl:compound').length).toBeGreaterThanOrEqual(20);
    expect(codes(got)).toEqual(codes(await evaluateEcl(store, UNSUPPORTED, newOp())));
    const nested = '(' + Array.from({ length: 12 }, () => '<< 138875005').join(' MINUS (') + ')'.repeat(11) + ') OR ' + UNSUPPORTED;
    places.length = 0;
    await evaluateEcl(store, nested, op);
    expect(places.filter((p) => p === 'ecl:compound').length).toBeGreaterThanOrEqual(11);
  });

  // main's code asks for a reference set's members where nothing can pause, so every row was read
  // and made into a record in one piece: 0.2 s for the ICD-10 map, 0.4-0.5 s for the ICD-10-CM map
  test('a reference set the expression names is read first, a range of concepts at a time', async () => {
    const R = '723561005';
    const rid = id(R);
    const rows = jest.spyOn(store, 'refsetMemberRows');
    const got = await evaluateEcl(store, `(^ ${R} {{ M attributeCardinality = "0..*" }}) OR ${UNSUPPORTED}`, newOp());
    const reads = rows.mock.calls.filter((c) => c[0] === rid);
    expect(reads.length).toBeGreaterThan(0);
    expect(reads.every((c) => c[2] && Array.isArray(c[2].concepts))).toBe(true);
    rows.mockRestore();
    const want = new Set(await ecl(`^ ${R} {{ M attributeCardinality = "0..*" }}`));
    for (const c of codes(await evaluateEcl(store, UNSUPPORTED, newOp()))) want.add(c);
    expect(codes(got)).toEqual([...want].sort());
    // and a reference set kept only as a stored set (no rows of its own) is still answered
    const simple = '723264001';
    expect(codes(await evaluateEcl(store, `(^ ${simple}) OR ${UNSUPPORTED}`, newOp())))
      .toEqual([...new Set([...(await ecl(`^ ${simple}`)), ...codes(await evaluateEcl(store, UNSUPPORTED, newOp()))])].sort());
  });

  // main's ECL walked up (or down) from each member through its concept records, and the view made
  // a new record, with five handles kept until the request ends, each time a concept was read:
  // >> (<< 64572001) was 2.9 million reads of 95,000 concepts, 14.5 million handles, 2.3 GB, 6 s
  test('a hierarchy operator on a set is answered from the stored sets, not by a walk from each member', async () => {
    const { servicesFor } = require('../../tx/sqlite-v2/sct-main-ecl');
    const parse = (text) => new ECLParser(new ECLLexer(text).tokenize()).parse();
    for (const op of ['<', '<<', '<!', '<<!', '>', '>>', '>!', '>>!', '!!>', '!!<']) {
      for (const set of ['(<< 404684003)', '(< 71388002 OR < 123037004)', '(^ 723264001)']) {
        const text = `${op} ${set}`;
        const sv = servicesFor({ store }, newOp());
        const read = jest.spyOn(sv.concepts, 'getConcept');
        const ctx = await sv._evalECLNode(parse(text), newOp());
        const got = sv._eclToIndexArray(ctx).map((i) => sv._v2.idOf(i));
        // (the set itself is read from stored sets too: nothing reads a concept record)
        expect([text, read.mock.calls.length]).toEqual([text, 0]);
        // and the operator adds no handles to what working the set out takes (^ lists the reference sets)
        const alone = servicesFor({ store }, newOp());
        await alone._evalECLNode(parse(set), newOp());
        const handles = (x) => x._v2.h.values.size + x._v2.h.thunks.size;
        expect([text, handles(sv) <= handles(alone) + 5]).toEqual([text, true]);
        // the engine's answer for the same expression
        expect([text, codes(got)]).toEqual([text, await ecl(text)]);
        // in index order, each concept once
        const indexes = sv._eclToIndexArray(ctx);
        expect(indexes.every((x, i) => i === 0 || indexes[i - 1] < x)).toBe(true);
      }
    }
  });

  test('a concept\'s record is made once a request, however often main\'s ECL reads it', () => {
    const { servicesFor } = require('../../tx/sqlite-v2/sct-main-ecl');
    const sv = servicesFor({ store }, newOp());
    const idx = sv.concepts.findConcept('404684003').index;
    const first = sv.concepts.getConcept(idx);
    const handles = sv._v2.h.values.size + sv._v2.h.thunks.size;
    for (let i = 0; i < 100; i++) expect(sv.concepts.getConcept(idx)).toBe(first);
    for (let i = 0; i < 100; i++) sv.getConceptParents(idx);
    expect(sv._v2.h.values.size + sv._v2.h.thunks.size).toBe(handles);
    expect(sv.getConceptParents(idx).length).toBeGreaterThan(0);
  });

  test('the members read in ranges are the members read at once, in the same order', async () => {
    const { servicesFor } = require('../../tx/sqlite-v2/sct-main-ecl');
    const R = '723561005';
    const records = async (preload) => {
      const sv = servicesFor({ store }, newOp());
      const idx = sv.concepts.findConcept(R).index;
      if (preload) await sv._v2PreloadMembers(id(R), newOp());
      const rec = sv._findRefSetRecord(idx);
      return sv.refSetMembers.getMembers(rec.membersByRef).map((m) => [m.ref, m.module, m.date, m.kind, (sv.refs.getReferences(m.values) || []).map((x, i) => (i % 2 === 0 && sv.refs.getReferences(m.values)[i + 1] === 5 ? sv.strings.getEntry(x) : x))]);
    };
    const { settings } = require('../../tx/sqlite-v2/settings');
    const saved = settings.memberRangeChunk;
    settings.memberRangeChunk = 100; // several ranges in a file of 2,286 concepts
    try {
      const once = await records(false);
      expect(once.length).toBeGreaterThan(50);
      expect(await records(true)).toEqual(once);
    } finally {
      settings.memberRangeChunk = saved;
    }
  });
});

// ---- only the part the engine can't evaluate goes to main's ECL ------------------------------------

// One feature the engine doesn't evaluate, anywhere in an expression, sent the whole expression to
// main's ECL, which reads a concept at a time: `(<< 404684003 {{ term = "heart" }}) AND (< 404684003 :
// { [1..1] 363698007 = << 39057004 })` took 4.3 s (the description filter alone is milliseconds in
// the engine), and `(>> (<< 64572001)) AND ...` 6 s and 1.5 GB. Now the smallest expression that
// holds the feature is handed on, as the text it was read from, and the rest stays with the engine.
describe('an expression the engine can\'t evaluate in part: only that part goes to main\'s ECL', () => {
  const M = require('../../tx/sqlite-v2/sct-main-ecl');
  const PART = '< 404684003 : { [1..1] 363698007 = << 123037004 }';
  const PART2 = '< 404684003 : { 363698007 != << 123037004 }';

  /** the codes in the provider's order, and the expressions main's ECL evaluated for them */
  async function run(text) {
    M.keptResults.clear();
    const p = await factory.build(newOp(), []);
    const prep = await p.getPrepContext(true, null);
    await p.filter(prep, true, 'constraint', '=', text);
    const sets = await p.executeFilters(prep);
    const out = [];
    while (await p.filterMore(prep, sets[0])) out.push(await p.code(await p.filterConcept(prep, sets[0])));
    return { codes: out, handedOn: [...M.keptResults.entries.values()].map((e) => e.text).sort() };
  }
  /** the expression evaluated by main's ECL as a whole (as it all was) */
  const whole = async (text) => codes(await evaluateEcl(store, text, newOp()));

  test('the part is handed on as it was written, and the answer is main\'s for the whole', async () => {
    const cases = [
      [`(<< 404684003 {{ term = "of" }}) AND (${PART})`, [PART]],
      [`(${PART})  OR /* a comment */ (<< 71388002 {{ C definitionStatus = primitive }})`, [PART]],
      [`(>> (<< 64572001)) AND (${PART})`, [PART]],
      [`(<< 404684003 MINUS (${PART})) AND << 64572001`, [PART]],
      [`(${PART}) MINUS (${PART2})`, [PART, PART2].sort()],
      [`< 404684003 : 363698007 = (< 123037004 : { [1..1] 272741003 = * })`, ['< 123037004 : { [1..1] 272741003 = * }']],
      [`(${PART}) {{ term = "of" }}`, [PART]],
      [`<< (${PART})`, [PART]],
      [`(!!> (<< 404684003)) OR (${PART})`, [PART]],
    ];
    for (const [text, parts] of cases) {
      const got = await run(text);
      expect([text, got.handedOn]).toEqual([text, parts]);
      expect([text, [...got.codes].sort()]).toEqual([text, await whole(text)]);
    }
    // (and they found something: the parts are not all empty)
    expect((await run(`(<< 404684003 {{ term = "of" }}) AND (${PART})`)).codes.length).toBeGreaterThan(0);
  });

  test('an expression that is the unsupported part itself goes as the text given, as before', async () => {
    const got = await run(`  ${PART}  `);
    expect(got.handedOn).toEqual([`  ${PART}  `]);
    expect([...got.codes].sort()).toEqual(await whole(PART));
  });

  // X : R is X AND (* : R): a base that is more than a concept with an operator stays with the
  // engine. `<< 404684003 {{ term = "..." }} : { [1..1] ... }` went whole: 3.7 s, main's ECL reading
  // the descriptions of every finding
  test('a refinement of a filtered or bracketed base: only `* : refinement` is handed on', async () => {
    const R = '{ [1..1] 363698007 = << 123037004 }';
    for (const base of ['<< 404684003 {{ term = "of" }}', '(<< 404684003 {{ C definitionStatus = primitive }})', '(< 404684003 OR < 71388002)', '^ 723264001']) {
      const text = `${base} : ${R}`;
      const got = await run(text);
      expect([text, got.handedOn]).toEqual([text, [`* : ${R}`]]);
      expect([text, [...got.codes].sort()]).toEqual([text, await whole(text)]);
    }
    // a plain base goes with its refinement: main's ECL tests the base's concepts only
    expect((await run(`<< 404684003 : ${R}`)).handedOn).toEqual([`<< 404684003 : ${R}`]);
    expect((await run(`(<< 71388002) AND (< 404684003 : ${R})`)).handedOn).toEqual([`< 404684003 : ${R}`]);
  });

  test('the order is the engine\'s for the whole, with main\'s order for the part', async () => {
    const part = (await run(PART)).codes;
    expect(part.length).toBeGreaterThan(5);
    // AND: the right side's order; OR: the left side's, then the rest; MINUS: the left side's
    const and = (await run(`(<< 404684003) AND (${PART})`)).codes;
    expect(and).toEqual(part);
    const or = (await run(`(${PART}) OR << 71388002`)).codes;
    expect(or.slice(0, part.length)).toEqual(part);
    const minus = (await run(`(${PART}) MINUS << 64572001`)).codes;
    expect(minus).toEqual(part.filter((c) => minus.includes(c)));
  });

  test('a part main\'s ECL refuses, or with a concept that isn\'t known, is the answer: not tried again as the whole', async () => {
    const refused = '^ [referencedComponentId] 723264001';
    M.keptResults.clear();
    await expect(ecl(`(${refused}) OR << 71388002`)).rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('not supported') });
    expect([...M.keptResults.entries.values()].map((e) => e.text)).toEqual([`(${refused})`]);
    M.keptResults.clear();
    await expect(ecl(`(< 404684003 : { [1..1] 363698007 = << 99999999999 }) OR << 71388002`)).rejects.toMatchObject({ statusCode: 400, message: expect.stringContaining('99999999999') });
    expect(M.keptResults.entries.size).toBeLessThanOrEqual(1);
  });

  test('a membership check ($validate-code) of such an expression', async () => {
    const text = `(<< 404684003 {{ term = "of" }}) AND (${PART})`;
    const all = (await run(text)).codes;
    expect(all.length).toBeGreaterThan(0);
    expect(await member(text, all[0])).toBe(true);
    expect(await member(text, '138875005')).toBe(false);
  });

  test('the parser notes the tokens each expression was read from; the compiler cuts its text out', () => {
    const text = '  (<< 404684003 /* x */ {{ term = "a b" }})\n AND ( < 71388002 : { 363698007 = * } , 116676008 = * ) ';
    const tokens = new ECLLexer(text).tokenize();
    const ast = new ECLParser(tokens).parse();
    const c = new Compiler({ store, grammar: {} });
    c._eclSrc = { text, tokens };
    expect(c.eclSourceOf(ast)).toBe(text.trim());
    expect(c.eclSourceOf(ast.left.focus)).toBe('<< 404684003 /* x */ {{ term = "a b" }}');
    expect(c.eclSourceOf(ast.right.focus)).toBe('< 71388002 : { 363698007 = * } , 116676008 = *');
    expect(c.eclRefinementSource(ast.right.focus)).toBe('{ 363698007 = * } , 116676008 = *');
    expect(c.eclSourceOf(ast.right.focus.base)).toBe('< 71388002');
    // the spans don't show in the tree (not enumerable), nor the tokens' ends
    expect(Object.keys(ast)).not.toContain('span');
    expect(Object.keys(tokens[0])).toEqual(['type', 'value']);
    // each text is the expression on its own
    for (const n of [ast.left.focus, ast.right.focus, ast.right.focus.base]) {
      expect(() => new ECLParser(new ECLLexer(c.eclSourceOf(n)).tokenize()).parse()).not.toThrow();
    }
  });
});
