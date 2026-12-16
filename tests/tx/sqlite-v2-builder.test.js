'use strict';

// The terminology file builder (tx/importers/sqlite-v2/builder.js) and index builder (indexes.js)
// on a small fixture: numbering invariants, items above concepts, the catalog's computed fields,
// stored sets equal to membership recomputed from the facts, the derived display rank, identifiers
// accepted as codes, the FHIR reading an importer declares (reading columns, item_use, filter rows,
// meta keys, concept.active from conceptStatus, the word index from search) and the format checks a
// reader makes before it reads a table.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');
const { RoaringBitmap32 } = require('roaring-js');
const { TerminologyBuilder, FORMAT } = require('../../tx/importers/sqlite-v2/builder');
const { buildIndexes } = require('../../tx/importers/sqlite-v2/indexes');
const { numberConcepts } = require('../../tx/importers/sqlite-v2/numbering');
const { SET_KIND } = require('../../tx/importers/sqlite-v2/sets');
const { openStore } = require('../../tx/sqlite-v2/store');

let dir;
beforeAll(() => { dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-')); });
afterAll(() => { fs.rmSync(dir, { recursive: true, force: true }); });

// root
// ├── B ── D ─┬─ F
// │           └─ G (also under E: polyhierarchy)
// ├── C ── E ─── G
// │        └──── H (inactive child of active E)
// └── Z (code sorts last, has no children)
// X: inactive, retired; Y: active, no links at all; Q: inactive parent of active R
// R: active, child of inactive Q only; S1: a reference set (record relation) with three members
function buildFixture(dest, { explicitPairs = null } = {}) {
  const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: 'http://example.org/cs', version: '1' });
  // filters on colour, size and site (note: none, so no property = value sets)
  b.reading({ filters: [{ each: { codes: ['colour', 'size', 'site'] }, operators: ['=', 'in'] }] });
  const isa = b.property({ code: 'isa', shape: 'link', subsumption: true });
  const colour = b.property({ code: 'colour', shape: 'literal', fhirType: 'string' });
  const size = b.property({ code: 'size', shape: 'literal', fhirType: 'integer' });
  const site = b.property({ code: 'site', shape: 'link' });
  const note = b.property({ code: 'note', shape: 'literal', fhirType: 'string' });
  const inactive = new Set(['H', 'X', 'Q']);
  const c = {};
  for (const code of ['X', 'G', 'F', 'Z', 'E', 'D', 'C', 'B', 'root', 'Y', 'H', 'Q', 'R', 'S1']) {
    c[code] = b.concept(code, { active: !inactive.has(code), display: `display ${code}` });
  }
  const edges = [['B', 'root'], ['C', 'root'], ['Z', 'root'], ['D', 'B'], ['F', 'D'], ['G', 'D'], ['E', 'C'],
    ['G', 'E'], ['H', 'E'], ['R', 'Q'], ['S1', 'root']];
  for (const [ch, pa] of edges) b.link(c[ch], isa, c[pa]);
  b.link(c.F, isa, c.Z, { active: false }); // history only: not an edge
  b.link(c.F, site, c.Y, { group: 1 });
  b.link(c.G, site, c.Y, { group: 2 });
  b.link(c.G, site, c.Y, { group: 3 });
  b.link(c.E, site, c.Z, { active: false });
  b.literal(c.F, colour, 'red');
  b.literal(c.G, colour, 'red');
  b.literal(c.D, colour, 'blue');
  b.literal(c.D, size, '1');
  b.literal(c.E, size, 1);
  b.literal(c.X, colour, 'red', { active: false });
  b.literal(c.F, note, 'a note');
  const s1 = b.property({ code: 'S1', shape: 'record', concept: c.S1, fields: [{ name: 'target', type: 's' }] });
  b.record(s1, c.F, { fields: [null] });
  b.record(s1, c.X, { fields: [null] });
  b.record(s1, c.G, { fields: ['T1'] });
  b.item(c.F, { language: 'en', use: { system: 'u', code: 'syn' }, text: 'eff', preferred: true });
  if (explicitPairs) {
    const anc = b.property({ code: 'ancestor', shape: 'link' });
    b.setClosureFrom(isa, anc);
    for (const [d, a] of explicitPairs) b.link(c[d], anc, c[a]);
  }
  const summary = b.finish();
  return { summary, db: new Database(dest, { readonly: true }) };
}

function sets(db) {
  const m = new Map();
  for (const r of db.prepare('SELECT kind, property_id, value, card, data FROM ix_set').all()) {
    const bm = RoaringBitmap32.deserialize(r.data, 'portable');
    expect(bm.size).toBe(r.card);
    m.set(`${r.kind}|${r.property_id}|${typeof r.value}|${r.value}`, Array.from(bm));
  }
  return m;
}
const ids = (db, codes) => codes.map(code => db.prepare('SELECT id FROM concept WHERE code = ?').pluck().get(code)).sort((a, b) => a - b);
const pid = (db, code) => db.prepare('SELECT id FROM property WHERE code = ?').pluck().get(code);

describe('sqlite-v2 numbering', () => {
  test('topological, depth-first, children in code order, active prefix', () => {
    const codes = ['r', 'a', 'b', 'c', 'x'];
    // r -> a, r -> b, a -> c, b -> c ; x inactive
    const r = numberConcepts({
      codes, active: Uint8Array.from([1, 1, 1, 1, 0]),
      childOf: Int32Array.from([1, 2, 3, 3]), parentOf: Int32Array.from([0, 0, 1, 2]),
    });
    expect(Array.from(r.order).map(i => codes[i])).toEqual(['r', 'a', 'b', 'c', 'x']);
    expect(r.activeCount).toBe(4);
  });

  test('sort key orders roots and siblings before code', () => {
    const codes = ['a', 'b', 'c'];
    const r = numberConcepts({ codes, active: Uint8Array.from([1, 1, 1]), childOf: new Int32Array(0),
      parentOf: new Int32Array(0), sortKey: Float64Array.from([2, 1, 1]) });
    expect(Array.from(r.order).map(i => codes[i])).toEqual(['b', 'c', 'a']);
  });
});

describe('sqlite-v2 terminology file builder', () => {
  let db, summary, S;
  beforeAll(() => {
    ({ db, summary } = buildFixture(path.join(dir, 'fixture.db')));
    S = sets(db);
  });
  afterAll(() => db.close());

  test('active concepts are exactly the prefix 1..active_count; items above every concept', () => {
    const cs = db.prepare('SELECT concept_count, active_count FROM code_system WHERE served = 1').get();
    expect(cs).toEqual({ concept_count: 14, active_count: 11 });
    const rows = db.prepare('SELECT id, active FROM concept ORDER BY id').all();
    rows.forEach(r => expect(r.active).toBe(r.id <= cs.active_count ? 1 : 0));
    expect(S.get(`${SET_KIND.active}|0|number|0`)).toEqual(rows.filter(r => r.active).map(r => r.id));
    expect(S.get(`${SET_KIND.all}|0|number|0`)).toEqual(rows.map(r => r.id));
    expect(db.prepare('SELECT min(id) FROM item').pluck().get()).toBe(15);
  });

  test('depth-first order: subtrees follow their root; polyhierarchy child after its last parent', () => {
    const order = db.prepare('SELECT code FROM concept ORDER BY id').all().map(r => r.code);
    // R's only parent is inactive, so R is a root among the active concepts.
    // Roots in code order (R, Y, root); G waits for its second parent E.
    expect(order).toEqual(['R', 'Y', 'root', 'B', 'D', 'F', 'C', 'E', 'G', 'S1', 'Z', 'H', 'Q', 'X']);
  });

  test('the catalog\'s computed fields: subject kind, by_target for the hierarchy; the reading columns\' defaults', () => {
    const row = (code) => db.prepare('SELECT shape, subject_kind, by_target, lookup, expansion, internal FROM property WHERE code = ?').get(code);
    const dflt = { lookup: 'default', expansion: 'asked', internal: 0 };
    expect(row('isa')).toEqual({ shape: 'link', subject_kind: 'concept', by_target: 1, ...dflt });
    expect(row('colour')).toEqual({ shape: 'literal', subject_kind: 'concept', by_target: 0, ...dflt });
    expect(row('S1')).toEqual({ shape: 'record', subject_kind: 'concept', by_target: 0, ...dflt });
    // the filter rows of the reading: one per property the generator names, in property id order
    expect(db.prepare('SELECT id, code, operators, reads, value_case FROM filter ORDER BY id').raw().all()).toEqual([
      [1, 'colour', '["=","in"]', '"colour"', 'any'], [2, 'size', '["=","in"]', '"size"', 'any'], [3, 'site', '["=","in"]', '"site"', 'any']]);
    // no removed column; requires the revision
    const cols = db.prepare('PRAGMA table_info(property)').all().map((c) => c.name);
    for (const c of ['filterable', 'filter_ops', 'report', 'reported_as', 'named_links', 'default_value']) expect(cols).not.toContain(c);
    expect(db.prepare("SELECT value FROM meta WHERE key = 'requires'").pluck().get()).toBe('["identifier-text","fhir-reading"]');
  });

  test('descendant sets equal the closure recomputed with a recursive CTE', () => {
    const anchors = db.prepare('SELECT id FROM concept').pluck().all();
    const stmt = db.prepare(`WITH RECURSIVE d(id) AS (
        SELECT subject_id FROM link l JOIN property p ON p.id = l.property_id
          WHERE p.subsumption = 1 AND l.active = 1 AND l.target_id = ?
        UNION SELECT l.subject_id FROM link l JOIN property p ON p.id = l.property_id JOIN d ON l.target_id = d.id
          WHERE p.subsumption = 1 AND l.active = 1)
      SELECT id FROM d ORDER BY id`);
    let stored = 0;
    for (const a of anchors) {
      const expected = stmt.pluck().all(a);
      const got = S.get(`${SET_KIND.descendants}|0|number|${a}`) || [];
      expect(got).toEqual(expected);
      if (expected.length) stored++;
    }
    expect(stored).toBe(summary.indexes.sets.descendants.sets);
    // spot check: G is under both D and E; the inactive history link F -> Z is not an edge
    expect(S.get(`${SET_KIND.descendants}|0|number|${ids(db, ['E'])[0]}`)).toEqual(ids(db, ['G', 'H']));
    expect(S.get(`${SET_KIND.descendants}|0|number|${ids(db, ['Z'])[0]}`)).toBeUndefined();
  });

  test('leaf = active concepts without descendants', () => {
    expect(S.get(`${SET_KIND.leaf}|0|number|0`)).toEqual(ids(db, ['F', 'G', 'R', 'S1', 'Y', 'Z']));
  });

  test('prop sets (the properties a filter row reads only) and has-property sets equal the active fact rows', () => {
    const site = pid(db, 'site'), colour = pid(db, 'colour'), size = pid(db, 'size'), note = pid(db, 'note');
    const [y] = ids(db, ['Y']);
    expect(S.get(`${SET_KIND.prop}|${site}|number|${y}`)).toEqual(ids(db, ['F', 'G']));
    expect(S.get(`${SET_KIND.prop}|${colour}|string|red`)).toEqual(ids(db, ['F', 'G']));
    expect(S.get(`${SET_KIND.prop}|${colour}|string|blue`)).toEqual(ids(db, ['D']));
    expect(S.get(`${SET_KIND.prop}|${size}|number|1`)).toEqual(ids(db, ['D', 'E'])); // '1' and 1 coerced to integer
    expect(S.get(`${SET_KIND.hasProp}|${colour}|number|0`)).toEqual(ids(db, ['D', 'F', 'G']));
    expect(S.get(`${SET_KIND.hasProp}|${site}|number|0`)).toEqual(ids(db, ['F', 'G']));
    // a property no filter can name has its has-property set and no property = value sets
    expect(S.get(`${SET_KIND.prop}|${note}|string|a note`)).toBeUndefined();
    expect(S.get(`${SET_KIND.hasProp}|${note}|number|0`)).toEqual(ids(db, ['F']));

    // generic recomputation for every prop set
    for (const [key, members] of S) {
      const [kind, prop, type, value] = key.split('|');
      if (Number(kind) !== SET_KIND.prop) continue;
      const v = type === 'number' ? Number(value) : value;
      const expected = db.prepare(`SELECT subject_id FROM link WHERE active = 1 AND property_id = ? AND target_id = ?
        UNION SELECT subject_id FROM literal WHERE active = 1 AND property_id = ? AND value = ? ORDER BY 1`)
        .pluck().all(Number(prop), v, Number(prop), v);
      expect(members).toEqual(expected);
    }
  });

  test('record members are a set (inactive concepts too); rows keep their fields in arrival order', () => {
    const s1 = pid(db, 'S1');
    expect(S.get(`${SET_KIND.refset}|${s1}|number|0`)).toEqual(ids(db, ['F', 'G', 'X']));
    const rows = db.prepare('SELECT c.code, r.seq, r.fields FROM record r JOIN concept c ON c.id = r.subject_id WHERE relation_id = ? ORDER BY r.seq').raw().all(s1);
    expect(rows).toEqual([['F', 0, '[null]'], ['X', 1, '[null]'], ['G', 2, '["T1"]']]);
  });

  test('items are renumbered in concept order and indexed for search', () => {
    const d = db.prepare('SELECT i.id, i.concept_id, i.language, i.text, i.active, i.preferred, u.code AS use FROM item i JOIN item_use u USING (use_id)').all();
    expect(d).toEqual([{ id: 15, concept_id: ids(db, ['F'])[0], language: 'en', text: 'eff', active: 1, preferred: 1, use: 'syn' }]);
    expect(db.prepare("SELECT rowid FROM ix_text_item WHERE ix_text_item MATCH 'eff'").pluck().all()).toEqual([15]);
  });

  test('meta: the format, the languages, provenance; PRAGMA user_version 1; a unique code index', () => {
    const m = Object.fromEntries(db.prepare('SELECT key, value FROM meta').raw().all());
    expect(m.format).toBe(FORMAT);
    expect(FORMAT).toBe('tx-terminology/1');
    expect(JSON.parse(m.languages)).toEqual(['en']);
    expect(m['provenance.importer']).toBe('test');
    // the FHIRsmith release that wrote the file
    expect(m['provenance.fhirsmith']).toBe(require('../../package.json').version);
    expect(db.pragma('user_version', { simple: true })).toBe(1);
    expect(db.prepare("SELECT sql FROM sqlite_master WHERE name = 'concept_code'").pluck().get()).toMatch(/^CREATE UNIQUE INDEX/);
  });

  test('statistics: sqlite_stat1 only, no sqlite_stat4', () => {
    expect(db.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'sqlite_stat%' ORDER BY 1").pluck().all()).toEqual(['sqlite_stat1']);
  });

  test('the index tables are rebuildable from the fact tables', () => {
    const copy = path.join(dir, 'rebuilt.db');
    fs.copyFileSync(path.join(dir, 'fixture.db'), copy);
    const w = new Database(copy);
    const dump = (d) => d.prepare('SELECT kind, property_id, value_kind, value, hex(data) FROM ix_set ORDER BY 1, 2, 3, 4').raw().all();
    const before = dump(w);
    buildIndexes(w);
    expect(dump(w)).toEqual(before);
    w.close();
  });
});

describe('sqlite-v2 display rank from language relations', () => {
  test('0 preferred in a display relation, 1 preferred in another, 2 otherwise (only items of the ranked use)', () => {
    const dest = path.join(dir, 'rank.db');
    const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/cs', version: '1' });
    const c = {};
    for (const code of ['A', 'B', 'US', 'GB', 'PREF', 'ACC']) c[code] = b.concept(code, { display: code });
    const lang = (code) => b.property({ code, shape: 'record', role: 'language', concept: c[code], fields: [{ name: 'acceptabilityId', type: 'c', target: true }] });
    const us = lang('US'), gb = lang('GB');
    const syn = { system: 's', code: 'syn' };
    const t = {};
    t.usPref = b.item(c.A, { use: syn, text: 'us preferred' });
    t.gbPref = b.item(c.A, { use: syn, text: 'gb preferred, us acceptable' });
    t.acc = b.item(c.A, { use: syn, text: 'acceptable only' });
    t.fsn = b.item(c.A, { use: { system: 's', code: 'fsn' }, text: 'fsn preferred' });
    t.none = b.item(c.B, { use: syn, text: 'no acceptability' });
    b.record(us, t.usPref, { target: c.PREF });
    b.record(gb, t.usPref, { target: c.ACC });
    b.record(gb, t.gbPref, { target: c.PREF });
    b.record(us, t.gbPref, { target: c.ACC });
    b.record(us, t.acc, { target: c.ACC });
    b.record(us, t.fsn, { target: c.PREF });
    b.setMeta('displayContexts', { relations: ['US'], preferred: 'PREF', use: syn });
    b.finish();
    const db = new Database(dest, { readonly: true });
    expect(db.prepare('SELECT text, rank FROM item ORDER BY id').raw().all()).toEqual([
      ['us preferred', 0], ['gb preferred, us acceptable', 1], ['acceptable only', 2], ['fsn preferred', 2], ['no acceptability', 2]]);
    db.close();
  });
});

describe('sqlite-v2 explicit ancestor pairs', () => {
  test('descendant sets come from the pairs (closure_from), not the edge closure', () => {
    // Path-style hierarchy: G is under E's path only.
    const pairs = [['B', 'root'], ['C', 'root'], ['D', 'root'], ['D', 'B'], ['F', 'D'], ['F', 'B'], ['F', 'root'],
      ['E', 'C'], ['E', 'root'], ['G', 'E'], ['G', 'C'], ['G', 'root'], ['Z', 'root'], ['S1', 'root']];
    const { db } = buildFixture(path.join(dir, 'pairs.db'), { explicitPairs: pairs });
    const S = sets(db);
    expect(S.get(`${SET_KIND.descendants}|0|number|${ids(db, ['D'])[0]}`)).toEqual(ids(db, ['F']));
    expect(S.get(`${SET_KIND.descendants}|0|number|${ids(db, ['E'])[0]}`)).toEqual(ids(db, ['G']));
    // the closure source has no sets of its own
    expect([...S.keys()].some((k) => k.startsWith(`${SET_KIND.prop}|${pid(db, 'ancestor')}|`))).toBe(false);
    db.close();
  });
});

describe('sqlite-v2 identifiers accepted as codes; definitions; the format check', () => {
  let file;
  beforeAll(() => {
    file = path.join(dir, 'ident.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/ident', version: '1' });
    const short = b.property({ code: 'short', shape: 'identifier' });
    const form = b.property({ code: 'form', shape: 'identifier' });
    const other = b.property({ code: 'other', shape: 'identifier' });
    const byValue = b.property({ code: 'byValue', shape: 'identifier', bySubject: false });
    const a = b.concept('A-1', { display: 'Alpha' });
    const k = b.concept('K-2', { display: 'Kappa' });
    b.identifier(short, 'A1', a, { resolves: 1 });          // an alias: answered as A-1
    b.identifier(form, '00002', k, { resolves: 2 });        // a code in its own right: answered as written
    b.identifier(other, 'X9', a);                           // not a code
    b.identifier(short, 'K-2', a, { resolves: 1 });         // the same value as a concept code: the concept wins
    b.identifier(byValue, 'V7', a);                         // read by value only: not in ix_by_subject
    b.item(a, { kind: 1, text: 'a definition with no use', preferred: true });
    b.item(k, { kind: 1, use: { system: 'u', code: 'def' }, text: 'a definition with a use', preferred: true });
    b.finish();
  });

  test('resolves 1 is answered with the concept\'s code, 2 as written, 0 not at all; a concept code wins', async () => {
    const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
    const { OperationContext } = require('../../tx/operation-context');
    const { TestUtilities } = require('../test-utilities');
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try {
      const p = await f.build(op, []);
      const code = async (c) => { const r = await p.locate(c); return r.context ? [await p.code(r.context), await p.display(r.context)] : null; };
      expect(await code('A1')).toEqual(['A-1', 'Alpha']);
      expect(await code('00002')).toEqual(['00002', 'Kappa']);
      expect(await code('X9')).toBeNull();
      expect(await code('K-2')).toEqual(['K-2', 'Kappa']);
    } finally { f.store.close(); }
  });

  test('by_subject: identifier rows read by subject are in ix_by_subject, only for the catalog rows that ask', () => {
    const db = new Database(file, { readonly: true });
    try {
      expect(db.prepare("SELECT code, by_subject FROM property WHERE shape = 'identifier' ORDER BY id").raw().all())
        .toEqual([['short', 1], ['form', 1], ['other', 1], ['byValue', 0]]);
      expect(db.prepare('SELECT p.code, x.value FROM ix_by_subject x JOIN property p ON p.id = x.property_id ORDER BY 1, 2').raw().all())
        .toEqual([['form', '00002'], ['other', 'X9'], ['short', 'A1'], ['short', 'K-2']]);
      expect(db.prepare("SELECT count(*) FROM sqlite_master WHERE name = 'identifier_subject'").pluck().get()).toBe(0);
      const { Store } = require('../../tx/sqlite-v2/store');
      const S = new Store(file, { db, unregistered: true });
      const a = db.prepare("SELECT id FROM concept WHERE code = 'A-1'").pluck().get();
      expect(S.alternateIdsOf(a).map((r) => [r.scheme, r.identifier])).toEqual([['short', 'A1'], ['short', 'K-2'], ['other', 'X9']]);
      // the reader's code probe says resolves > 0, so it reads the partial index identifier_code
      expect(S.identifierAsCode('A1').code).toBe('A-1');
      const probe = [...S._stmts.keys()].find((q) => /FROM main\.identifier/.test(q));
      const plan = db.prepare(`EXPLAIN QUERY PLAN ${probe}`).all('A1').map((r) => r.detail).join('; ');
      expect(plan).toMatch(/USING INDEX identifier_code/);
    } finally { db.close(); }
  });

  test('a definition is a designation only when it has a use; the definition shown either way', () => {
    const S = openStore(file, { unregistered: true });
    try {
      const rows = S.designationRows([S.idOf('A-1'), S.idOf('K-2')]);
      expect(rows.get(S.idOf('A-1')) || []).toEqual([]);
      expect(rows.get(S.idOf('K-2')).map((d) => d.term)).toEqual(['a definition with a use']);
      expect(S.rowForCode('A-1').definition).toBe('a definition with no use');
    } finally { S.close(); }
  });

  test('a file of the earlier sqlite-v2 schema, or of another format version, is refused with what to do', () => {
    const v5 = path.join(dir, 'old-v5.db');
    const d = new Database(v5);
    d.exec('CREATE TABLE cs_config (key TEXT, value TEXT); CREATE TABLE concept_set (kind INTEGER); PRAGMA user_version = 5;');
    d.close();
    expect(() => openStore(v5)).toThrow(/earlier version of the sqlite-v2 importers.*re-import it/);
    const older = path.join(dir, 'old-format.db');
    fs.copyFileSync(file, older);
    const w = new Database(older);
    w.exec("UPDATE meta SET value = 'tx-terminology/0.3' WHERE key = 'format'; PRAGMA user_version = 0;");
    w.close();
    expect(() => openStore(older)).toThrow(/format tx-terminology\/0\.3; this server reads tx-terminology\/1: re-import/);
  });

  test('an import that fails leaves the destination as it was, and no stage or build file', async () => {
    const dest = path.join(dir, 'replace-me.db');
    const make = (code, { failIn } = {}) => {
      const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
      b.codeSystem({ uri: 'http://example.org/replace', version: '1' });
      b.concept(code, { display: code });
      if (failIn === 'indexes') b.deriveIndexes(() => { throw new Error('killed while indexing'); });
      return b;
    };
    make('first').finish();
    const codes = () => {
      const S = openStore(dest, { unregistered: true });
      try { return S.db.prepare('SELECT code FROM concept').pluck().all(); } finally { S.close(); }
    };
    expect(codes()).toEqual(['first']);
    const leftovers = () => fs.readdirSync(dir).filter((f) => f.startsWith('replace-me.db.'));
    // fails inside finish (after the facts are written, while the indexes are built)
    expect(() => make('second', { failIn: 'indexes' }).finish()).toThrow(/killed while indexing/);
    expect(codes()).toEqual(['first']);
    expect(leftovers()).toEqual([]);
    // fails before finish (an importer's own error): it aborts the builder (as every importer does)
    const b = make('third');
    expect(fs.existsSync(`${dest}.stage`)).toBe(true);
    b.abort();
    expect(codes()).toEqual(['first']);
    expect(leftovers()).toEqual([]);
    // a run that was killed leaves its stage and build files: the next run removes them first
    fs.writeFileSync(`${dest}.stage`, 'left by a killed run');
    fs.writeFileSync(`${dest}.build`, 'left by a killed run');
    make('fourth').finish();
    expect(codes()).toEqual(['fourth']);
    expect(leftovers()).toEqual([]);
    // without overwrite an existing destination is refused, and left alone
    expect(() => new TerminologyBuilder(dest, { importer: 'test' })).toThrow(/Destination exists/);
    expect(codes()).toEqual(['fourth']);
  });

  test('a file without meta complete (an import or index build that stopped part way) is refused at open', () => {
    const f = path.join(dir, 'incomplete.db');
    fs.copyFileSync(file, f);
    const w = new Database(f);
    expect(w.prepare("SELECT value FROM meta WHERE key = 'complete'").pluck().get()).toBe('true');
    // dropping the indexes (indexes.js --drop-only) takes it away, with the integrity facts
    const { dropIndexes } = require('../../tx/importers/sqlite-v2/indexes');
    dropIndexes(w);
    expect(w.prepare("SELECT count(*) FROM meta WHERE key IN ('complete', 'integrity')").pluck().get()).toBe(0);
    w.close();
    const msg = /incomplete terminology file \(meta complete is missing: its import or index build did not finish\): re-import it/;
    expect(() => openStore(f)).toThrow(msg);
    const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
    return expect(loadSqliteV2Factory({}, f)).rejects.toThrow(msg).then(() => {
      // verify.js names it too
      const { verifyFile } = require('../../tx/importers/sqlite-v2/verify');
      expect(verifyFile(f).find((r) => r.check === 'format')).toMatchObject({ ok: false, detail: expect.stringMatching(/incomplete/) });
      // rebuilding the indexes finishes the file again
      const r = new Database(f);
      buildIndexes(r);
      const { analyze, finishFile } = require('../../tx/importers/sqlite-v2/builder');
      analyze(r);
      finishFile(r, f);
      r.close();
      const S = openStore(f, { unregistered: true });
      S.close();
    });
  });

  test('meta keys: defaults, the ones a file sets, a malformed value or a key of an earlier revision refused at open, an unknown key ignored', () => {
    const S = openStore(file, { unregistered: true });
    try {
      expect(S.conceptStatus).toEqual([]);
      expect(S.order).toEqual({});
      expect(S.versionRule).toEqual({ match: 'exact' });
      expect(S.search).toBeNull();
      expect(S.grammar).toBeNull();
    } finally { S.close(); }
    const withMeta = (name, rows) => {
      const f = path.join(dir, name);
      fs.copyFileSync(file, f);
      const w = new Database(f);
      for (const [k, v] of rows) w.prepare('INSERT OR REPLACE INTO meta VALUES (?, ?)').run(k, v);
      w.close();
      return f;
    };
    const bad = (key, value, msg) => expect(() => openStore(withMeta('bad-meta.db', [[key, value]]))).toThrow(msg);
    bad('order', '{"expansion": ["sideways"]}', /meta order = .* is not a value this server knows/);
    bad('version', '{"match": "fuzzy"}', /meta version = .* is not a value/);
    bad('grammar', 'snomed', /is not JSON/);
    bad('compatibility', '{"colour": true}', /meta compatibility = .* is not a value/);
    bad('behaviour.grammar', '"snomed"', /behaviour.grammar is a key of an earlier revision/);
    bad('ix.ix_word.names', '{}', /ix.ix_word.names is a key of an earlier revision/);
    bad('requires', '["identifier-text"]', /written before the fhir-reading revision/);
    const G = openStore(withMeta('meta-ok.db', [['colour', '"red"'], ['version', '{"match": "prefix"}']]), { unregistered: true });
    try {
      expect(G.versionRule).toEqual({ match: 'prefix' });
      expect(G.meta.get('colour')).toBe('"red"');
    } finally { G.close(); }
    // the builder refuses a key it does not know and a malformed value of one it knows
    const never = (fn, msg) => {
      const b = new TerminologyBuilder(path.join(dir, 'never.db'), { overwrite: true, importer: 'test' });
      b.codeSystem({ uri: 'http://example.org/x', version: '1' });
      b.concept('a');
      fn(b);
      expect(() => b.finish()).toThrow(msg);
    };
    never((b) => b.reading({ meta: { version: { match: 'nickname' } } }), /meta version = .* is not a value/);
    never((b) => b.reading({ meta: { colour: 'red' } }), /meta colour is not a key this builder knows/);
  });
});

describe('sqlite-v2 the FHIR reading an importer declares', () => {
  // A: status retired (inactive), B: status old (inactive and deprecated; the inactive reading
  // ignored by compatibility), C: status hidden (unlisted), D: no status, stated inactive by the
  // importer, E: stated inactive, status active
  let file, db;
  const reading = {
    meta: {
      conceptStatus: [{ property: 'status', values: { retired: ['inactive'], old: ['inactive', 'deprecated'], hidden: ['unlisted'] } }],
      order: { expansion: ['id'], searchTies: ['code'] },
      search: { names: { items: { designations: true } }, shortlist: 10 },
      version: { match: 'prefix' },
      implicitMaps: { base: 'http://example.org/cm/', maps: [['http://example.org/m', 'm']] },
      compatibility: { statusReadingsIgnored: [{ property: 'status', values: { old: ['inactive'] } }] },
    },
    rows: [
      { codeContains: '@', internal: true },
      { code: 'parent', fhirCode: 'broader', lookupRank: 1 },
      { valueSystem: 'http://example.org/other', fhirCode: 'other' },
      { code: 'status', lookup: 'never', expansion: 'never' },
      { shape: 'link', lookup: 'named', alsoAskedAs: ['linked'] },
      { shape: 'mapping', lookupRank: 9 },
    ],
    newProperties: [
      { code: 'RELATED', shape: 'item-use', fhirType: 'string' },
      { code: 'UNUSED', shape: 'item-use', fhirType: 'string' },
      { code: 'm', shape: 'mapping', fhirType: 'Coding' },
    ],
    uses: [
      { code: 'syn', role: 'display', languageDisplayRank: 1 },
      { code: 'rel', asProperty: 'RELATED' },
      { code: 'absent', asProperty: 'UNUSED' },
    ],
    mappingsByImplicitMaps: true,
    filters: [
      { each: { shapes: ['link', 'union'] }, operators: ['=', 'in'], valuePrefix: 'X:', linksAsDisplay: true },
      { code: 'kind', operators: ['='], reads: 'kind', valueCase: 'exact', whereLiteral: { status: 'active' } },
      { codePattern: '^p:(.+)$', operators: ['exists'], reads: '{1}' },
      { code: 'concept', operators: ['is-a', '='], reads: 'concept' },
    ],
  };
  beforeAll(() => {
    file = path.join(dir, 'reading.db');
    const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/reading', version: '1' });
    b.reading(reading);
    const parent = b.property({ code: 'parent', shape: 'link', subsumption: true, uri: 'http://example.org/parent' });
    const status = b.property({ code: 'status', shape: 'literal', fhirType: 'code', role: 'status' });
    const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'code' });
    const rel = b.property({ code: 'rel', shape: 'link' });
    const relAt = b.property({ code: 'rel@x', shape: 'link', uri: 'http://example.org/rel' });
    const grp = b.property({ code: 'grp', shape: 'link' });
    b.propertyMember(grp, relAt);
    const alt = b.property({ code: 'alt', shape: 'identifier', valueSystem: 'http://example.org/other' });
    const c = {};
    for (const [code, active] of [['A', true], ['B', true], ['C', true], ['D', false], ['E', false], ['R', true]]) c[code] = b.concept(code, { active, display: `display ${code}` });
    for (const code of ['A', 'B', 'C', 'D', 'E']) b.link(c[code], parent, c.R);
    b.literal(c.A, status, 'retired');
    b.literal(c.B, status, 'old');
    b.literal(c.C, status, 'hidden');
    b.literal(c.E, status, 'active');
    b.literal(c.R, status, 'active');
    b.literal(c.A, kind, 'k1');
    b.link(c.A, rel, c.R);
    b.link(c.B, relAt, c.R);
    b.identifier(alt, 'Z1', c.A);
    b.item(c.A, { language: 'en', use: { system: 's', code: 'syn' }, text: 'alpha name' });
    b.item(c.C, { language: 'en', use: { system: 's', code: 'syn' }, text: 'hidden name' });
    b.item(c.A, { language: 'en', use: { system: 's', code: 'rel' }, text: 'related words' });
    b.mapping(c.A, { system: 'http://example.org/m', code: 'M1', relationship: 'equivalent' });
    b.mapping(c.A, { system: 'http://example.org/unmapped', code: 'U1', relationship: 'equivalent' });
    b.finish();
    db = new Database(file, { readonly: true });
  });
  afterAll(() => db.close());

  test('concept.active from conceptStatus: inactive exactly where a reading is inactive (less the ignored readings), active first', () => {
    const rows = Object.fromEntries(db.prepare('SELECT code, active FROM concept').raw().all());
    expect(rows).toEqual({ A: 0, B: 1, C: 1, D: 1, E: 1, R: 1 });
    expect(db.prepare('SELECT active_count FROM code_system').pluck().get()).toBe(5);
    expect(db.prepare("SELECT id FROM concept WHERE code = 'A'").pluck().get()).toBe(6);
  });

  test('the reading columns: the first rule that selects a row; internal rows never reported and without a uri', () => {
    const cols = 'code, shape, fhir_code, also_asked_as, lookup, expansion, lookup_rank, internal, uri, subject_kind';
    const row = (code) => db.prepare(`SELECT ${cols} FROM property WHERE code = ?`).get(code);
    expect(row('parent')).toMatchObject({ fhir_code: 'broader', lookup: 'default', lookup_rank: 1, also_asked_as: null });
    expect(row('rel')).toMatchObject({ shape: 'link', lookup: 'named', also_asked_as: '["linked"]' });
    expect(row('rel@x')).toMatchObject({ internal: 1, lookup: 'never', expansion: 'never', uri: null });
    expect(row('grp')).toMatchObject({ shape: 'union', lookup: 'default' });
    expect(row('alt')).toMatchObject({ fhir_code: 'other' });
    expect(row('status')).toMatchObject({ lookup: 'never', expansion: 'never' });
    // the rows the reading adds, after the importer's; an item-use row only where a use names it
    expect(db.prepare('SELECT code, shape, fhir_type, lookup_rank, subject_kind FROM property WHERE id > 7 ORDER BY id').raw().all())
      .toEqual([['RELATED', 'item-use', 'string', null, 'concept'], ['m', 'mapping', 'Coding', 9, 'concept']]);
  });

  test('item_use, mapping.property_id by the implicit maps', () => {
    expect(db.prepare('SELECT code, role, as_property, language_display_rank FROM item_use ORDER BY use_id').raw().all())
      .toEqual([['syn', 'display', null, 1], ['rel', null, 'RELATED', null]]);
    const m = db.prepare("SELECT id FROM property WHERE code = 'm'").pluck().get();
    expect(db.prepare('SELECT code, property_id FROM mapping ORDER BY code').raw().all()).toEqual([['M1', m], ['U1', null]]);
  });

  test('the filter rows, in order: the generator (not internal rows), then the explicit ones', () => {
    expect(db.prepare('SELECT code, code_pattern, operators, reads, value_prefix, value_case, value_as_display, where_literal FROM filter ORDER BY id').raw().all()).toEqual([
      ['parent', null, '["=","in"]', '"parent"', 'X:', 'any', 1, null],
      ['rel', null, '["=","in"]', '"rel"', 'X:', 'any', 1, null],
      ['grp', null, '["=","in"]', '"grp"', 'X:', 'any', 0, null],
      ['kind', null, '["="]', '"kind"', null, 'exact', 0, '{"status":"active"}'],
      [null, '^p:(.+)$', '["exists"]', '"{1}"', null, 'any', 0, null],
      ['concept', null, '["is-a","="]', '"concept"', null, 'any', 0, null]]);
  });

  test('ix_set kind 5 sets: the properties a filter row reads (union members, {1} captures), where_literal, conceptStatus', () => {
    const { setPropertyIds } = require('../../tx/importers/sqlite-v2/indexes');
    const code = (id) => db.prepare('SELECT code FROM property WHERE id = ?').pluck().get(id);
    expect([...setPropertyIds(db)].map(code).sort()).toEqual(['alt', 'grp', 'kind', 'parent', 'rel', 'rel@x', 'status']);
    const withSets = db.prepare('SELECT DISTINCT p.code FROM ix_set x JOIN property p ON p.id = x.property_id WHERE x.kind = 5 ORDER BY 1').pluck().all();
    // (parent: the hierarchy; alt: an identifier, never a property = value set)
    expect(withSets).toEqual(['kind', 'parent', 'rel', 'rel@x', 'status']);
  });

  test('the word index from search.names, without the unlisted concepts; the counts row with search.shortlist', () => {
    const words = db.prepare("SELECT word FROM ix_word WHERE word <> '' ORDER BY 1").pluck().all();
    expect(words).toContain('alpha');
    expect(words).not.toContain('hidden');
    expect(words).toContain('related'); // (excludeUses not stated: every designation and item)
    expect(db.prepare("SELECT length(ids) FROM ix_word WHERE word = ''").pluck().get()).toBe(2 * 7);
    expect(db.prepare("SELECT count(*) FROM meta WHERE key LIKE 'ix.ix_word.%'").pluck().get()).toBe(2);
  });

  test('ix_word bitmaps are run-optimized portable Roaring bitmaps and roundtrip cleanly', () => {
    const f = path.join(dir, 'ix-word-runopt.db');
    const b = new TerminologyBuilder(f, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/runopt', version: '1' });
    b.reading({ meta: { search: { names: { display: 'en' } } } });
    // 10 consecutive active concepts sharing a word -> run container (SERIAL_COOKIE = 12347 -> 0x3b300000)
    for (let i = 1; i <= 10; i++) b.concept(`C${String(i).padStart(2, '0')}`, { display: `sharedrun word${i}` });
    b.finish();
    const d = new Database(f);
    try {
      const { digests } = require('../../tx/importers/sqlite-v2/verify-indexes');
      const { dropIndexes } = require('../../tx/importers/sqlite-v2/indexes');
      const blob = d.prepare("SELECT ids FROM ix_word WHERE lang = 'en' AND word = 'sharedrun'").pluck().get();
      expect(Buffer.isBuffer(blob)).toBe(true);
      // CRoaring portable run-optimized cookie (12347 = 0x303b little-endian -> 3b 30 00 00)
      expect(blob.readUInt16LE(0)).toBe(12347);
      expect(RoaringBitmap32.deserialize(blob, 'portable').toArray()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      // Rebuilding indexes reproduces the exact same ix_word bytes
      const before = digests(d);
      dropIndexes(d);
      buildIndexes(d);
      expect(digests(d)).toEqual(before);
    } finally { d.close(); }
  });

  test('the reader opens it; verify finds every contract kept', () => {
    const S = openStore(file, { unregistered: true });
    try {
      expect(S.filters.map((f) => f.code ?? String(f.pattern))).toHaveLength(6);
      expect(S.catalog.get('RELATED').use.code).toBe('rel');
    } finally { S.close(); }
    const { verifyFile } = require('../../tx/importers/sqlite-v2/verify');
    expect(verifyFile(file).filter((r) => !r.ok)).toEqual([]);
  });

  test('without search: no word index and no ix.ix_word keys; without a reading: no filter rows', () => {
    const f = path.join(dir, 'nosearch.db');
    const b = new TerminologyBuilder(f, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    const a = b.concept('a', { display: 'some words' });
    b.item(a, { language: 'en', text: 'more words' });
    b.finish();
    const d = new Database(f, { readonly: true });
    try {
      expect(d.prepare('SELECT count(*) FROM ix_word').pluck().get()).toBe(0);
      expect(d.prepare("SELECT count(*) FROM meta WHERE key LIKE 'ix.ix_word.%'").pluck().get()).toBe(0);
      expect(d.prepare('SELECT count(*) FROM filter').pluck().get()).toBe(0);
    } finally { d.close(); }
  });

  test('refused: a property spec of an earlier revision, an unknown reading member, a filter named by an internal row', () => {
    const b = new TerminologyBuilder(path.join(dir, 'never2.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    expect(() => b.property({ code: 'p', shape: 'literal', fhirType: 'string', filterable: false })).toThrow(/filterable belong to an earlier revision/);
    expect(() => b.property({ code: 'q', shape: 'link', report: 'never' })).toThrow(/report belong to an earlier revision/);
    expect(() => b.reading({ behaviour: {} })).toThrow(/unknown member behaviour/);
    const c = new TerminologyBuilder(path.join(dir, 'never3.db'), { overwrite: true, importer: 'test' });
    c.codeSystem({ uri: 'http://example.org/x', version: '1' });
    c.reading({ rows: [{ code: 'secret', internal: true }], filters: [{ code: 'secret', operators: ['='], reads: 'secret' }] });
    c.property({ code: 'secret', shape: 'literal', fhirType: 'string' });
    c.concept('a');
    expect(() => c.finish()).toThrow(/named by the internal property secret/);
    // a filter of another name may read it
    const d = new TerminologyBuilder(path.join(dir, 'never4.db'), { overwrite: true, importer: 'test' });
    d.codeSystem({ uri: 'http://example.org/x', version: '1' });
    d.reading({ rows: [{ code: 'secret', internal: true }], filters: [{ code: 'open', operators: ['='], reads: 'secret' }] });
    d.property({ code: 'secret', shape: 'literal', fhirType: 'string' });
    d.concept('a');
    expect(() => d.finish()).not.toThrow();
  });

  test('mapping_system_code index: indexed files probe SQLite directly without _mappingIndex; legacy files without it fall back cleanly', () => {
    const targetSys = 'http://example.org/target';
    const otherSys = 'http://example.org/other';
    const indexedFile = path.join(dir, 'mapping-indexed.db');
    const b = new TerminologyBuilder(indexedFile, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/src', version: '1' });
    const c1 = b.concept('SRC-1', { display: 'Source One' });
    b.concept('SRC-2', { display: 'Source Two' });
    b.mapping(c1, { system: targetSys, code: 'TGT-1', relationship: 'equivalent' });
    b.finish();

    // (a) Freshly built file has mapping_system_code and never allocates _mappingIndex
    const S = openStore(indexedFile, { unregistered: true });
    try {
      expect(S.hasMappingSystemCodeIndex).toBe(true);
      const id1 = S.idOf('SRC-1');
      const id2 = S.idOf('SRC-2');
      expect(S.hasMap(id1, targetSys, 'NO-SUCH')).toBe(true);
      expect(S.hasMap(null, targetSys, 'TGT-1')).toBe(true);
      expect(S.hasMap(id2, targetSys, 'NO-SUCH')).toBe(false);
      expect(S.hasMap(id1, otherSys, 'TGT-1')).toBe(false);

      expect(S.hasMapForCode(targetSys, 'SRC-1')).toBe(true);
      expect(S.hasMapForCode(targetSys, 'TGT-1')).toBe(true);
      expect(S.hasMapForCode(targetSys, 'SRC-2')).toBe(false);
      expect(S.hasMapForCode(targetSys, 'NO-SUCH')).toBe(false);
      expect(S.hasMapForCode(otherSys, 'SRC-1')).toBe(false);

      // In-memory index must never be built when the SQLite index exists
      expect(S._mappingIndexBySystem).toBeUndefined();

      // Reverse probe uses the mapping_system_code index
      const plan = S.db.prepare('EXPLAIN QUERY PLAN SELECT 1 FROM main.mapping WHERE system = ? AND code = ? LIMIT 1')
        .all(targetSys, 'TGT-1').map((r) => r.detail).join('; ');
      expect(plan).toMatch(/USING COVERING INDEX mapping_system_code|USING INDEX mapping_system_code/);
    } finally {
      S.close();
    }

    // (b) Legacy file lacking the (system, code) index falls back to lazy _mappingIndex
    const legacyFile = path.join(dir, 'mapping-legacy.db');
    fs.copyFileSync(indexedFile, legacyFile);
    const rw = new Database(legacyFile);
    try {
      rw.exec('DROP INDEX mapping_system_code');
    } finally {
      rw.close();
    }

    const legacyStore = openStore(legacyFile, { unregistered: true });
    try {
      expect(legacyStore.hasMappingSystemCodeIndex).toBe(false);
      const id1 = legacyStore.idOf('SRC-1');
      const id2 = legacyStore.idOf('SRC-2');
      expect(legacyStore.hasMap(id1, targetSys, 'NO-SUCH')).toBe(true);
      expect(legacyStore.hasMap(null, targetSys, 'TGT-1')).toBe(true);
      expect(legacyStore.hasMap(id2, targetSys, 'NO-SUCH')).toBe(false);
      expect(legacyStore.hasMap(id1, otherSys, 'TGT-1')).toBe(false);

      expect(legacyStore.hasMapForCode(targetSys, 'SRC-1')).toBe(true);
      expect(legacyStore.hasMapForCode(targetSys, 'TGT-1')).toBe(true);
      expect(legacyStore.hasMapForCode(targetSys, 'SRC-2')).toBe(false);
      expect(legacyStore.hasMapForCode(targetSys, 'NO-SUCH')).toBe(false);
      expect(legacyStore.hasMapForCode(otherSys, 'SRC-1')).toBe(false);

      expect(legacyStore._mappingIndexBySystem).toBeInstanceOf(Map);
      expect(legacyStore._mappingIndexBySystem.has(targetSys)).toBe(true);

      // what it keeps, for the caches page, and dropping it: read again when next needed
      const stats = legacyStore.mappingIndexStats();
      expect(stats.count).toBeGreaterThan(0);
      expect(stats.entries).toBeGreaterThan(0);
      legacyStore.dropMappingIndexes();
      expect(legacyStore.mappingIndexStats()).toEqual({ count: 0, entries: 0 });
      expect(legacyStore.hasMapForCode(targetSys, 'SRC-1')).toBe(true);
      expect(legacyStore.mappingIndexStats().count).toBeGreaterThan(0);
    } finally {
      legacyStore.close();
    }
  });
});
