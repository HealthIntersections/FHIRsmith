'use strict';

// The terminology file format (tx/sqlite-v2/README.md): the meta rule (requires, known keys checked,
// unknown keys ignored, the builder's own list), on a small generic fixture.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('better-sqlite3');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const { readMeta } = require('../../tx/sqlite-v2/meta');

let dir;
beforeAll(() => { dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-r2-')); });
afterAll(() => { fs.rmSync(dir, { recursive: true, force: true }); });

let seq = 0;
/** a small file: a hierarchy, a literal, designations, identifiers; build(b, c) adds to it */
function fixture(build = null, { uri = 'http://example.org/cs' } = {}) {
  const dest = path.join(dir, `f${++seq}.db`);
  const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri, version: '1', name: 'Example', title: 'The Example System', caseSensitive: true, hierarchyMeaning: 'is-a' });
  const isa = b.property({ code: 'parent', shape: 'link', subsumption: true });
  const colour = b.property({ code: 'colour', shape: 'literal', fhirType: 'string' });
  const c = {};
  for (const code of ['root', 'A', 'B', 'C', 'X']) c[code] = b.concept(code, { active: code !== 'X', display: `display ${code}` });
  for (const ch of ['A', 'B']) b.link(c[ch], isa, c.root);
  b.link(c.C, isa, c.A);
  b.literal(c.A, colour, 'red');
  b.literal(c.B, colour, 'blue');
  const syn = { system: 'http://example.org/use', code: 'syn', display: 'Synonym' };
  b.item(c.A, { language: 'en', use: syn, text: 'apple tree' });
  b.item(c.A, { language: 'de', use: syn, text: 'Apfelbaum' });
  b.item(c.B, { language: 'en', use: syn, text: 'banana tree' });
  b.item(c.B, { language: 'en', use: syn, text: 'banana tree' });
  if (build) build(b, c);
  b.finish();
  return dest;
}

/** a copy of a file with meta rows set (value null: deleted) */
function withMeta(file, rows) {
  const f = path.join(dir, `m${++seq}.db`);
  fs.copyFileSync(file, f);
  const w = new Database(f);
  for (const [k, v] of Object.entries(rows)) {
    if (v === null) w.prepare('DELETE FROM meta WHERE key = ?').run(k);
    else w.prepare('INSERT OR REPLACE INTO meta VALUES (?, ?)').run(k, v);
  }
  w.close();
  return f;
}

function withStore(file, fn) {
  const S = openStore(file, { unregistered: true });
  try { return fn(S); } finally { S.close(); }
}

describe('P1. meta: requires, known keys checked, unknown keys ignored', () => {
  let base;
  beforeAll(() => { base = fixture(); });

  test('a required feature this reader does not know refuses the file, naming it', () => {
    expect(() => openStore(withMeta(base, { requires: '["identifier-text", "time-travel"]' }))).toThrow(/requires the feature time-travel, which this server does not know/);
  });

  test('requires must be a list of distinct strings', () => {
    expect(() => openStore(withMeta(base, { requires: '"identifier-text"' }))).toThrow(/meta requires = "identifier-text" is not a value/);
    expect(() => openStore(withMeta(base, { requires: '["a", "a"]' }))).toThrow(/meta requires = .* is not a value/);
  });

  test('an unknown meta key is ignored (a behaviour.* key too)', () => {
    const f = withMeta(base, { 'colour.of.the.day': 'blue', 'behaviour.colour': 'not even JSON', 'ix.ix_word.someday': '{' });
    withStore(f, (S) => {
      expect(S.system).toBe('http://example.org/cs');
      expect(S.behaviour.colour).toBeUndefined();
    });
    const m = readMeta(new Database(f, { readonly: true }).prepare('SELECT key, value FROM meta').raw().all(), f);
    expect(m.ignored.sort()).toEqual(['behaviour.colour', 'colour.of.the.day', 'ix.ix_word.someday']);
  });

  test('a known key with a malformed value is refused, naming key and value', () => {
    expect(() => openStore(withMeta(base, { 'behaviour.expansionOrder': '"sideways"' }))).toThrow(/meta behaviour.expansionOrder = "sideways" is not a value this server knows/);
    expect(() => openStore(withMeta(base, { 'behaviour.distinctDesignationTexts': 'yes' }))).toThrow(/meta behaviour.distinctDesignationTexts = yes is not JSON/);
    expect(() => openStore(withMeta(base, { languages: '"en"' }))).toThrow(/meta languages = "en" is not a value/);
    expect(() => openStore(withMeta(base, { 'ix.ix_order.walk.reached': '-1' }))).toThrow(/meta ix.ix_order.walk.reached = -1 is not a value/);
    expect(() => openStore(withMeta(base, { propertyUris: '[["code"]]' }))).toThrow(/meta propertyUris = .* is not a value/);
    withStore(withMeta(base, { propertyUris: '[["code", "http://example.org/p#code"]]' }), (S) => expect(S.conceptCount).toBe(5));
  });

  test('the builder refuses to finish a file with a key it does not know', () => {
    const b = new TerminologyBuilder(path.join(dir, 'never.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    b.concept('a');
    b.setMeta('dispalyContexts', { relations: [], preferred: 'x' });
    expect(() => b.finish()).toThrow(/meta dispalyContexts is not a key this builder knows/);
    const b2 = new TerminologyBuilder(path.join(dir, 'never2.db'), { overwrite: true, importer: 'test' });
    b2.codeSystem({ uri: 'http://example.org/x', version: '1' });
    b2.concept('a');
    b2.setBehaviour('expansionOrdre', 'stored');
    expect(() => b2.finish()).toThrow(/meta behaviour.expansionOrdre is not a key this builder knows/);
  });

  test('readBehaviour (exported): every behaviour key with its default, the file\'s values, a malformed one refused', () => {
    const { readBehaviour } = require('../../tx/sqlite-v2/store');
    const b = readBehaviour([['behaviour.expansionOrder', '"stored"'], ['behaviour.unknown', 'x']], 'f');
    expect(b).toMatchObject({ expansionOrder: 'stored', lookupName: 'name', grammar: null, expansionLimit: 0 });
    expect(b.unknown).toBeUndefined();
    expect(() => readBehaviour([['behaviour.lookupName', '"nick"']], 'f')).toThrow(/behaviour.lookupName = "nick" is not a value/);
  });

  test('provenance.* is free-form', () => {
    const b = new TerminologyBuilder(path.join(dir, 'prov.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    b.concept('a');
    b.setMeta('provenance.anything', 'goes');
    b.finish();
    withStore(path.join(dir, 'prov.db'), (S) => expect(S.conceptCount).toBe(1));
  });
});


describe('P2. identifier values are TEXT (requires identifier-text)', () => {
  let file;
  beforeAll(() => {
    file = fixture((b, c) => {
      const ndc = b.property({ code: 'alias', shape: 'identifier' });
      b.identifier(ndc, '00123', c.A, { resolves: 2 });
      b.identifier(ndc, '123', c.B, { resolves: 2 });
      b.identifier(ndc, 456, c.C); // a number: stored as text too
    });
  });

  test('the builder writes requires identifier-text; every stored value is text', () => {
    const db = new Database(file, { readonly: true });
    try {
      expect(JSON.parse(db.prepare("SELECT value FROM meta WHERE key = 'requires'").pluck().get())).toEqual(['identifier-text']);
      expect(db.prepare('SELECT DISTINCT typeof(value) FROM identifier').pluck().all()).toEqual(['text']);
      expect(db.prepare('SELECT value FROM identifier ORDER BY value').pluck().all()).toEqual(['00123', '123', '456']);
    } finally { db.close(); }
  });

  test('probes with integer-looking values match, one by one and as a list through json_each', () => {
    withStore(file, (S) => {
      expect(S.identifierAsCode('123').code).toBe('B');
      expect(S.identifierAsCode('00123').code).toBe('A');
      const def = S.catalog.get('alias');
      expect(S.subjectsOfIdentifiers(def, ['123', '456', '00123'])).toEqual([S.idOf('A'), S.idOf('B'), S.idOf('C')].sort((a, b) => a - b));
      expect(S.subjectsOfIdentifiers(def, [456])).toEqual([S.idOf('C')]);
    });
  });

  test('a file that does not require identifier-text (built before identifier values were text) is refused', () => {
    expect(() => openStore(withMeta(file, { requires: null }))).toThrow(/built before identifier values were text .* rebuild it with the importers, or upgrade it/);
    expect(() => openStore(withMeta(file, { requires: '[]' }))).toThrow(/built before identifier values were text/);
  });
});

describe('P3. word index: the names selection as data, stemmers per language, little-endian counts', () => {
  const ti = require('../../tx/sqlite-v2/text-index');
  const { stemmerName } = require('../../tx/library/text-match');
  // A: display, en syn 'apple tree', de syn 'Apfelbaum', an inactive en syn, a definition without a
  // use, a related name, an item with no language; B: two 'banana tree' syns, flagged; C: nothing
  const rich = (names) => fixture((b, c) => {
    b.setMeta('ix.ix_word.names', names);
    const flag = b.property({ code: 'FLAG', shape: 'literal', fhirType: 'string' });
    b.literal(c.B, flag, 'N');
    b.item(c.A, { language: 'en', use: { system: 'u', code: 'syn' }, text: 'withered tree', active: false });
    b.item(c.A, { kind: 1, language: 'en', text: 'a definition without use' });
    b.item(c.A, { language: 'en', use: { system: 'u', code: 'RELATED' }, text: 'related wording' });
    b.item(c.C, { use: { system: 'u', code: 'syn' }, text: 'unlabelled cherry' });
  });
  const names = (file) => withStore(file, (S) => {
    const out = [];
    S.eachSearchName((id, lang, term) => out.push([S.conceptRows([id]).get(id).code, lang, term]));
    return out.sort((x, y) => String(x).localeCompare(String(y)));
  });

  test('display: every non-empty display under the stated language; no items', () => {
    const got = names(rich({ display: 'en-GB' }));
    expect(got).toEqual(['A', 'B', 'C', 'X', 'root'].map((c) => [c, 'en', `display ${c}`]).sort((x, y) => String(x).localeCompare(String(y))));
  });

  test('items: every item of the served system in its own language (none: the default language, then en)', () => {
    const got = names(rich({ items: {} }));
    expect(got.filter((r) => r[0] === 'A').map((r) => r[2]).sort()).toEqual(['Apfelbaum', 'a definition without use', 'apple tree', 'related wording', 'withered tree']);
    expect(got.find((r) => r[2] === 'Apfelbaum')[1]).toBe('de');
    expect(got.find((r) => r[2] === 'unlabelled cherry')[1]).toBe('en');
  });

  test('items.active, items.designations, items.excludeUses', () => {
    expect(names(rich({ items: { active: true } })).map((r) => r[2])).not.toContain('withered tree');
    expect(names(rich({ items: { designations: true } })).map((r) => r[2])).not.toContain('a definition without use');
    const ex = names(rich({ items: { excludeUses: ['RELATED', 'not-a-use'] } })).map((r) => r[2]);
    expect(ex).not.toContain('related wording');
    expect(ex).toContain('apple tree');
  });

  test('items.includeUses: only the items with a listed use (null: no use), combined with the other fields', () => {
    expect(names(rich({ items: { includeUses: ['RELATED', null] } })).map((r) => r[2]).sort()).toEqual(['a definition without use', 'related wording']);
    expect(names(rich({ items: { includeUses: ['RELATED', null], designations: true } })).map((r) => r[2])).toEqual(['related wording']);
    expect(names(rich({ items: { includeUses: ['not-a-use'] } }))).toEqual([]);
    expect(() => openStore(withMeta(rich({ items: {} }), { 'ix.ix_word.names': '{"items": {"includeUses": "syn"}}' }))).toThrow(/is not a value/);
  });

  test('items.conceptsWith: only the items of concepts with a row of that property; items.language: every item under it', () => {
    expect(names(rich({ items: { conceptsWith: 'FLAG', language: 'en' } }))).toEqual([['B', 'en', 'banana tree'], ['B', 'en', 'banana tree']]);
    expect(names(rich({ items: { conceptsWith: 'NO-SUCH-PROPERTY' } }))).toEqual([]);
    expect(new Set(names(rich({ items: { language: 'fr' } })).map((r) => r[1]))).toEqual(new Set(['fr']));
  });

  test('a file without ix.ix_word.names has no names to search, whatever its system (no table of systems)', () => {
    expect(names(withMeta(rich({ items: {} }), { 'ix.ix_word.names': null }))).toEqual([]);
    const sct = fixture((b) => b.setMeta('ix.ix_word.names', { items: { active: true, designations: true }, counts: true }), { uri: 'http://snomed.info/sct' });
    expect(names(sct).length).toBeGreaterThan(0);
    const without = withMeta(sct, { 'ix.ix_word.names': null });
    expect(names(without)).toEqual([]);
    withStore(without, (S) => {
      expect(ti.textIndexOf(S)).not.toBeInstanceOf(ti.WordIndex);
      expect(S.searchText('apple', null, 'designation', 'en').size).toBe(0);
    });
  });

  test('rebuilding the indexes of a file without ix.ix_word.names (node indexes.js) writes no word index', () => {
    const { spawnSync } = require('child_process');
    const f = withMeta(rich({ items: {} }), { 'ix.ix_word.names': null });
    const r = spawnSync(process.execPath, [path.join(__dirname, '../../tx/importers/sqlite-v2/indexes.js'), f], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    const db = new Database(f, { readonly: true });
    try {
      expect(db.prepare('SELECT count(*) FROM ix_word').pluck().get()).toBe(0);
      expect(db.prepare("SELECT count(*) FROM meta WHERE key LIKE 'ix.ix_word.%'").pluck().get()).toBe(0);
    } finally { db.close(); }
  });

  test('the index builder writes the selection, the stemmer of each language, and the counts row little-endian (2 * (N + 1) bytes)', () => {
    const f = rich({ items: { active: true, designations: true }, counts: true });
    const db = new Database(f, { readonly: true });
    try {
      const meta = (k) => db.prepare('SELECT value FROM meta WHERE key = ?').pluck().get(k);
      expect(JSON.parse(meta('ix.ix_word.names'))).toEqual({ items: { active: true, designations: true }, counts: true });
      expect(JSON.parse(meta('ix.ix_word.stemmers'))).toEqual({ de: stemmerName('de'), en: stemmerName('en') });
      expect(stemmerName('en')).toBe('natural:PorterStemmer');
      expect(stemmerName('xx')).toBe('none');
      const n = db.prepare('SELECT concept_count FROM code_system WHERE served = 1').pluck().get();
      const row = db.prepare("SELECT ids FROM ix_word WHERE lang = 'en' AND word = ''").pluck().get();
      expect(row.length).toBe(2 * (n + 1));
      const B = db.prepare("SELECT id FROM concept WHERE code = 'B'").pluck().get();
      const A = db.prepare("SELECT id FROM concept WHERE code = 'A'").pluck().get();
      expect(row.readUInt16LE(2 * B)).toBe(2); // banana, tree
      expect(row.readUInt16LE(2 * A)).toBe(4); // apple, tree, related, wording (the inactive syn and the definition are not names)
      expect(Array.from(ti.countsFromLE(ti.countsToLE(Uint16Array.from([1, 258, 65535]))))).toEqual([1, 258, 65535]);
      expect([...ti.countsToLE(Uint16Array.from([258]))]).toEqual([2, 1]);
    } finally { db.close(); }
    // without counts: no counts row
    const g = rich({ items: {} });
    const dg = new Database(g, { readonly: true });
    try { expect(dg.prepare("SELECT count(*) FROM ix_word WHERE word = ''").pluck().get()).toBe(0); } finally { dg.close(); }
  });

  test('a language whose stemmer is not this server\'s is searched without the stored index, the others with it', () => {
    const f = rich({ items: { active: true, designations: true }, counts: true });
    // de named with a stemmer this server does not have; the stored de rows emptied to show they are not read
    const g = withMeta(f, { 'ix.ix_word.stemmers': JSON.stringify({ de: 'snowball:german', en: stemmerName('en') }) });
    const w = new Database(g);
    w.prepare("UPDATE ix_word SET ids = ? WHERE lang = 'de' AND word <> ''").run(Buffer.from(new (require('roaring').RoaringBitmap32)().serialize('portable')));
    w.prepare("UPDATE ix_word SET ids = ? WHERE lang = 'en' AND word = 'banana'").run(Buffer.from(new (require('roaring').RoaringBitmap32)().serialize('portable')));
    w.close();
    withStore(g, (S) => {
      const index = ti.textIndexOf(S);
      expect(index.memLangs).toEqual(new Set(['de']));
      const codes = (bm) => bm.toArray().map((id) => S.conceptRows([id]).get(id).code);
      expect(codes(S.searchText('apfelbaum', null, 'designation', 'de'))).toEqual(['A']);
      // en is read from the stored index (where banana was emptied above)
      expect(codes(S.searchText('apple', null, 'designation', 'en'))).toEqual(['A']);
      expect(codes(S.searchText('banana', null, 'designation', 'en'))).toEqual([]);
    });
    // the file's own stemmers: the stored index for every language
    withStore(f, (S) => expect(ti.textIndexOf(S)).toBeInstanceOf(ti.WordIndex));
    // no ix.ix_word.stemmers: the stored index is not used (every language from the names, in memory)
    withStore(withMeta(f, { 'ix.ix_word.stemmers': null }), (S) => {
      expect(ti.textIndexOf(S)).toBeInstanceOf(ti.SplitTextIndex);
      expect(ti.textIndexOf(S).memLangs).toEqual(new Set(['de', 'en']));
    });
  });

  test('a malformed selection is refused', () => {
    const f = rich({ items: {} });
    expect(() => openStore(withMeta(f, { 'ix.ix_word.names': '{"items": {"active": "yes"}}' }))).toThrow(/meta ix.ix_word.names = .* is not a value/);
    expect(() => openStore(withMeta(f, { 'ix.ix_word.names': '{"scope": "snomed"}' }))).toThrow(/meta ix.ix_word.names = .* is not a value/);
  });
});

describe('P4. behaviour and order keys: the file\'s value obeyed, absent = the default', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const { Designations } = require('../../tx/library/designations');
  const { writeOrderArray } = require('../../tx/importers/sqlite-v2/indexes');
  let op, base;
  const factories = [];
  beforeAll(async () => {
    op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    base = fixture((b, c) => {
      const site = b.property({ code: 'site', shape: 'link' });
      const area = b.property({ code: 'area', shape: 'link' });
      // links of A: area -> 'B' (seq 1), site -> 'root' (seq 2), site -> 'C' (seq 0), site -> 'B' (seq 3)
      b.link(c.A, area, c.B, { seq: 1 });
      b.link(c.A, site, c.root, { seq: 2 });
      b.link(c.A, site, c.C, { seq: 0 });
      b.link(c.A, site, c.B, { seq: 3 });
      b.item(c.C, { language: 'en', text: 'cherry preferred', preferred: true });
    });
  });
  afterAll(() => { for (const f of factories) f.store.close(); });
  const provider = async (file) => {
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    factories.push(f);
    return { f, p: await f.build(op, []) };
  };
  const designations = async (p, code) => {
    const ds = new Designations(op.i18n.languageDefinitions);
    await p.designations((await p.locate(code)).context, ds);
    return ds.designations.filter((d) => !d.isDisplay && d.value !== `display ${code}`).map((d) => [d.value, d.use ? d.use.code : null]);
  };
  const lookup = async (p, code) => {
    const params = [];
    await p.extendLookup((await p.locate(code)).context, [], params);
    return params.map((x) => x.part.find((y) => y.name === 'code').valueCode + '=' + (x.part.find((y) => y.name === 'value').valueCode || x.part.find((y) => y.name === 'value').valueString));
  };

  test('defaults: lookupName the name, versionAlgorithm none, every use kept, every text', async () => {
    const { f, p } = await provider(base);
    expect(p.lookupName()).toBe('Example');
    expect(p.versionAlgorithm()).toBeNull();
    expect(await designations(p, 'B')).toEqual([['banana tree', 'syn'], ['banana tree', 'syn']]);
    expect(await designations(p, 'C')).toEqual([['cherry preferred', null]]);
    expect(f.engine._order).toBeFalsy();
  });

  test('behaviour.description is not a key (no answer reads it): a file carrying it is served, the key ignored', () => {
    const f = withMeta(base, { 'behaviour.description': '"name"' });
    withStore(f, (S) => expect(S.behaviour.description).toBeUndefined());
    const db = new Database(f, { readonly: true });
    try { expect(readMeta(db.prepare('SELECT key, value FROM meta').raw().all(), f).ignored).toEqual(['behaviour.description']); } finally { db.close(); }
  });

  test('lookupName, versionAlgorithm', async () => {
    const { p } = await provider(withMeta(base, { 'behaviour.lookupName': '"title"', 'behaviour.versionAlgorithm': '"semver"' }));
    expect(p.lookupName()).toBe('The Example System');
    expect(p.versionAlgorithm()).toBe('semver');
    // with meta titles: the title of the first requested language that has one
    const t = await provider(withMeta(base, { 'behaviour.lookupName': '"title"', titles: '{"de": "Das Beispiel"}' }));
    expect(t.p.lookupName({ languages: [{ code: 'fr' }, { code: 'de-AT' }] })).toBe('Das Beispiel');
    expect(t.p.lookupName({ languages: [{ code: 'fr' }] })).toBe('The Example System');
  });

  test('designationUses drop, distinctDesignationTexts, preferredForLanguage', async () => {
    expect(await designations((await provider(withMeta(base, { 'behaviour.designationUses': '"drop"' }))).p, 'B')).toEqual([['banana tree', null], ['banana tree', null]]);
    expect(await designations((await provider(withMeta(base, { 'behaviour.distinctDesignationTexts': 'true' }))).p, 'B')).toEqual([['banana tree', 'syn']]);
    expect(await designations((await provider(withMeta(base, { 'behaviour.preferredForLanguage': 'true' }))).p, 'C')).toEqual([['cherry preferred', 'preferredForLanguage']]);
  });

  test('expansionOrder: stored lists in ix_order rank; ids (the default) in concept id order', async () => {
    const stored = withMeta(base, { 'behaviour.expansionOrder': '"stored"' });
    const w = new Database(stored);
    const codes = w.prepare('SELECT id, code FROM concept ORDER BY code DESC').raw().all();
    const n = codes.length;
    const ids = new Uint32Array(n + 1), rank = new Uint32Array(n + 1);
    codes.forEach(([id], i) => { ids[i] = id; rank[id] = i; });
    ids[n] = 0; rank[0] = n;
    writeOrderArray(w, 'rank', rank);
    writeOrderArray(w, 'ids', ids);
    w.close();
    const { f } = await provider(stored);
    expect(f.engine._order).toBeTruthy();
    const listed = f.engine.ordered({ t: 'all' }).map((id) => f.store.conceptRows([id]).get(id).code);
    expect(listed).toEqual(['root', 'X', 'C', 'B', 'A']);
  });

  test('linkOrder: property (default), seq, property-seq, target-int; a value it does not know is refused', async () => {
    const order = async (v) => (await lookup((await provider(v ? withMeta(base, { linkOrder: v }) : base)).p, 'A')).filter((x) => !x.startsWith('colour') && !x.startsWith('parent'));
    // property ids: parent 1, colour 2, site 3, area 4
    expect(await order(null)).toEqual(['site=B', 'site=C', 'site=root', 'area=B']);
    expect(await order('property')).toEqual(['site=B', 'site=C', 'site=root', 'area=B']);
    expect(await order('seq')).toEqual(['site=C', 'area=B', 'site=root', 'site=B']);
    expect(await order('property-seq')).toEqual(['site=C', 'site=root', 'site=B', 'area=B']);
    expect(await order('target-int')).toEqual(['site=C', 'area=B', 'site=root', 'site=B']);
    expect(() => openStore(withMeta(base, { linkOrder: 'random' }))).toThrow(/meta linkOrder = random is not a value/);
    expect(() => openStore(withMeta(base, { searchTieBreak: 'id' }))).toThrow(/meta searchTieBreak = id is not a value/);
  });

  test('searchTieBreak rank: hits of equal score in the stored rank order', async () => {
    const f = withMeta(base, { searchTieBreak: 'rank' });
    const w = new Database(f);
    // rank: B before A (both match "tree" equally)
    const id = (c) => w.prepare('SELECT id FROM concept WHERE code = ?').pluck().get(c);
    const n = w.prepare('SELECT count(*) FROM concept').pluck().get();
    const order = ['B', 'A', 'C', 'X', 'root'].map(id);
    const ids = new Uint32Array(n + 1), rank = new Uint32Array(n + 1);
    order.forEach((x, i) => { ids[i] = x; rank[x] = i; });
    writeOrderArray(w, 'rank', rank);
    writeOrderArray(w, 'ids', ids);
    w.close();
    const codes = (S, ids2) => Array.from(ids2).map((x) => S.conceptRows([x]).get(x).code);
    const gen = require('../../tx/sqlite-v2/text-index').genericTextSearch;
    withStore(base, (S) => expect(codes(S, gen(S, 'tree', 'en', 'en').ids)).toEqual(['A', 'B']));
    withStore(f, (S) => expect(codes(S, gen(S, 'tree', 'en', 'en').ids)).toEqual(['B', 'A']));
  });

  test('behaviour.aliases (identifier-aliased codes): this reader does not implement them and refuses a file that sets it; the three old keys are unknown', () => {
    expect(() => openStore(withMeta(base, { 'behaviour.aliases': '{"extension": "http://example.org/ext"}' }))).toThrow(/behaviour.aliases is set .* does not implement/);
    expect(() => openStore(withMeta(base, { 'behaviour.aliases': '{"literals": {"kind": "{code}"}}' }))).toThrow(/behaviour.aliases is set/);
    expect(() => openStore(withMeta(base, { 'behaviour.aliases': '{"param": "x"}' }))).toThrow(/behaviour.aliases = .* is not a value/);
    withStore(withMeta(base, { 'behaviour.aliases': 'null', 'behaviour.aliasLiterals': '{"kind": "{code}"}', 'behaviour.aliasProperty': '"x"' }), (S) => {
      expect(S.behaviour.aliases).toBeNull();
      expect(S.behaviour.aliasLiterals).toBeUndefined();
    });
  });
});

describe('P5. grammar: an open string, implemented by name; behaviour.filters applied', () => {
  const { loadSqliteV2Factory, factoryForGrammar } = require('../../tx/sqlite-v2/index');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
  const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
  const { Engine } = require('../../tx/sqlite-v2/engine/engine');
  let base, i18n;
  beforeAll(async () => {
    base = fixture();
    const { OperationContext } = require('../../tx/operation-context');
    const { TestUtilities } = require('../test-utilities');
    i18n = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions())).i18n;
  });

  test('the registry: plain codes and snomed served; any other grammar refused, whatever the system', async () => {
    expect(factoryForGrammar(null, 'f')).toBe(SqliteV2Factory);
    expect(factoryForGrammar('snomed', 'f')).toBe(SnomedV2Factory);
    for (const g of ['icd11', 'some-grammar']) {
      const f = withMeta(base, { 'behaviour.grammar': JSON.stringify(g) });
      withStore(f, (S) => expect(S.behaviour.grammar).toBe(g));
      await expect(loadSqliteV2Factory(i18n, f)).rejects.toThrow(new RegExp(`its codes are in the grammar ${g} \\(behaviour.grammar\\), which this server does not implement`));
      // nor does the plain-code provider serve it when loaded directly
      await expect(new SqliteV2Factory(i18n, f).load()).rejects.toThrow(/its codes are in the grammar/);
    }
    expect(() => openStore(withMeta(base, { 'behaviour.grammar': '""' }))).toThrow(/behaviour.grammar = "" is not a value/);
  });

  test('a filter, operator or value not in behaviour.filters is FILTER_NOT_UNDERSTOOD; a listed one is answered; the file is served', () => {
    const f = withMeta(base, { 'behaviour.filters': JSON.stringify([{ code: 'colour', operator: ['=', 'in'], values: ['red', 'blue'] }, { code: 'inactive', operator: ['='] }]) });
    withStore(f, (S) => {
      const c = new Compiler({ store: S, dialect: {} });
      const e = new Engine(S);
      const codes = (node) => e.evaluate(node).toArray().map((id) => S.conceptRows([id]).get(id).code).sort();
      expect(codes(c.filter('colour', '=', 'red'))).toEqual(['A']);
      expect(codes(c.filter('colour', 'in', 'red,blue'))).toEqual(['A', 'B']);
      expect(codes(c.filter('inactive', '=', 'true'))).toEqual(['X']);
      for (const [p, o, v] of [['colour', 'regex', 'r.*'], ['colour', '=', 'green'], ['colour', 'in', 'red,green'], ['parent', '=', 'A'], ['concept', 'is-a', 'A']]) {
        let err = null;
        try { c.filter(p, o, v); } catch (x) { err = x; }
        expect(err && err.notUnderstood).toEqual([p, o, v]);
      }
    });
    // without the list: every filter the catalog allows
    withStore(base, (S) => {
      const c = new Compiler({ store: S, dialect: {} });
      expect(new Engine(S).evaluate(c.filter('concept', 'is-a', 'A')).size).toBe(2);
    });
  });
});

describe('P6. contracts checked by the builder; the CodeSystem columns kept; cheap id checks at open', () => {
  const { checkContracts } = require('../../tx/importers/sqlite-v2/builder');
  let base;
  beforeAll(() => { base = fixture((b) => b.setMeta('ix.ix_word.names', { items: {}, counts: true })); });
  /** a writable copy changed by sql, its contracts checked */
  const broken = (sql, ...args) => {
    const f = path.join(dir, `c${++seq}.db`);
    fs.copyFileSync(base, f);
    const w = new Database(f);
    if (typeof sql === 'function') sql(w); else w.prepare(sql).run(...args);
    return () => { try { checkContracts(w); } finally { w.close(); } };
  };

  test('a finished file keeps every contract', () => {
    const db = new Database(base, { readonly: true });
    try { expect(checkContracts(db)).toBe(true); } finally { db.close(); }
  });

  test('each contract a builder checks', () => {
    expect(broken('UPDATE concept SET id = 99 WHERE id = (SELECT max(id) FROM concept)')).toThrow(/contract: concept ids are not exactly 1\.\.5/);
    expect(broken('UPDATE concept SET active = 0 WHERE id = 1')).toThrow(/contract: the active concepts are not exactly 1\.\.4/);
    expect(broken('UPDATE item SET id = id + 100 WHERE id = (SELECT max(id) FROM item)')).toThrow(/contract: item ids are not exactly/);
    expect(broken('UPDATE property SET subsumption = 1')).toThrow(/contract: more than one property with subsumption = 1/);
    expect(broken("UPDATE ix_set SET value_kind = 2 WHERE kind = 1")).toThrow(/ix_set rows break the key conventions/);
    expect(broken('DELETE FROM ix_in WHERE subject_id = (SELECT max(subject_id) FROM ix_in)')).toThrow(/contract: ix_in does not hold exactly/);
    expect(broken("UPDATE ix_word SET ids = x'0000' WHERE word = '' AND lang = 'en'")).toThrow(/contract: ix_word counts row of en is 2 bytes, not 12/);
    expect(broken("DELETE FROM meta WHERE key = 'ix.ix_word.stemmers'")).toThrow(/contract: ix_word language .* has no entry in meta ix.ix_word.stemmers/);
    expect(broken("INSERT OR REPLACE INTO meta VALUES ('behaviour.expansionOrder', '\"stored\"')")).toThrow(/contract: behaviour.expansionOrder "stored" without ix_order rank and ids/);
    expect(broken('DROP INDEX item_concept')).toThrow(/contract: the index item_concept is missing/);
    expect(broken("DELETE FROM meta WHERE key = 'requires'")).toThrow(/contract: meta requires is missing/);
    expect(broken("DELETE FROM meta WHERE key = 'ix.ix_word.names'")).toThrow(/contract: the word index has no meta ix.ix_word.names/);
    expect(broken('ANALYZE')).toThrow(/contract: sqlite_stat4 is present/);
  });

  test('the builder refuses to finish a file that breaks one (a kind 4 set holding its own anchor)', () => {
    const descendants = broken((w) => {
      const { RoaringBitmap32 } = require('roaring');
      const [value] = w.prepare('SELECT value FROM ix_set WHERE kind = 4 LIMIT 1').raw().get();
      const bm = new RoaringBitmap32([value]);
      w.prepare('UPDATE ix_set SET data = ?, card = 1 WHERE kind = 4 AND value = ?').run(Buffer.from(bm.serialize('portable')), value);
    });
    expect(descendants).toThrow(/include the concept itself/);
  });

  test('code_system keeps case_sensitive, hierarchy_meaning, release_date; isCaseSensitive reads case_sensitive; n_rows and target_kind are gone', async () => {
    const db = new Database(base, { readonly: true });
    try {
      const cols = db.prepare('PRAGMA table_info(code_system)').all().map((c) => c.name);
      expect(cols).toEqual(expect.arrayContaining(['case_sensitive', 'hierarchy_meaning', 'release_date']));
      const pcols = db.prepare('PRAGMA table_info(property)').all().map((c) => c.name);
      expect(pcols).not.toContain('n_rows');
      expect(pcols).not.toContain('target_kind');
    } finally { db.close(); }
    const insensitive = fixture((b) => { b.systems[0].caseSensitive = false; });
    withStore(insensitive, (S) => expect(S.caseSensitive).toBe(false));
    withStore(base, (S) => expect(S.caseSensitive).toBe(true));
  });

  test('a reader refuses a file whose concept or item ids are out of range', () => {
    const f = path.join(dir, `ids${++seq}.db`);
    fs.copyFileSync(base, f);
    const w = new Database(f);
    w.prepare('UPDATE code_system SET concept_count = concept_count + 1 WHERE served = 1').run();
    w.close();
    expect(() => openStore(f)).toThrow(/concept ids are not 1\.\.6 \(concept_count\)/);
  });
});

describe('P7. integrity facts written by the builder; verify.js checks a file on request', () => {
  const { spawnSync } = require('child_process');
  const VERIFY = path.join(__dirname, '../../tx/importers/sqlite-v2/verify.js');
  const run = (file) => spawnSync(process.execPath, [VERIFY, file], { encoding: 'utf8' });
  let base;
  beforeAll(() => { base = fixture((b) => b.setMeta('ix.ix_word.names', { items: {} })); });
  const copy = (change) => {
    const f = path.join(dir, `v${++seq}.db`);
    fs.copyFileSync(base, f);
    change(f);
    return f;
  };

  test('the builder writes meta integrity: items, schema and catalog digests', () => {
    const db = new Database(base, { readonly: true });
    try {
      const v = JSON.parse(db.prepare("SELECT value FROM meta WHERE key = 'integrity'").pluck().get());
      expect(Object.keys(v)).toEqual(['items', 'schema', 'catalog']);
      expect(v.items).toBe(db.prepare('SELECT count(*) FROM item').pluck().get());
      expect(v.schema).toBe(require('../../tx/sqlite-v2/integrity').schemaDigest(db));
    } finally { db.close(); }
  });

  test('a finished file passes, and lists what was checked', () => {
    const r = run(base);
    expect(r.stdout).toMatch(/^ok {3}format/m);
    expect(r.stdout).toMatch(/^ok {3}contracts/m);
    expect(r.stdout).toMatch(/^ok {3}integrity: catalog digest/m);
    expect(r.status).toBe(0);
  });

  test('a file without integrity facts is checked for the rest (they are optional)', () => {
    const f = copy((p) => { const w = new Database(p); w.exec("DELETE FROM meta WHERE key = 'integrity'"); w.close(); });
    const r = run(f);
    expect(r.stdout).toMatch(/integrity: the file states no integrity facts/);
    expect(r.status).toBe(0);
    // a reader opens it as any file
    withStore(f, (S) => expect(S.conceptCount).toBe(5));
  });

  test('corrupted copies fail with a non-zero exit, naming the check', () => {
    const appended = copy((p) => fs.appendFileSync(p, Buffer.alloc(100)));
    expect(run(appended).status).toBe(1);
    expect(run(appended).stdout).toMatch(/^FAIL integrity: file length/m);
    const catalog = copy((p) => { const w = new Database(p); w.exec("UPDATE property SET filterable = 0 WHERE code = 'colour'"); w.close(); });
    expect(run(catalog).stdout).toMatch(/^FAIL integrity: catalog digest/m);
    expect(run(catalog).status).toBe(1);
    const index = copy((p) => { const w = new Database(p); w.exec('DROP INDEX item_concept'); w.close(); });
    const r = run(index);
    expect(r.stdout).toMatch(/^FAIL contracts: contract: the index item_concept is missing/m);
    expect(r.stdout).toMatch(/^FAIL integrity: schema digest/m);
    expect(r.status).toBe(1);
    const meta = copy((p) => { const w = new Database(p); w.exec("UPDATE meta SET value = '\"sideways\"' WHERE key = 'behaviour.expansionOrder'; INSERT OR REPLACE INTO meta VALUES ('behaviour.expansionOrder', '\"sideways\"')"); w.close(); });
    expect(run(meta).stdout).toMatch(/^FAIL meta: .*behaviour.expansionOrder = "sideways"/m);
    expect(run(path.join(dir, 'no-such.db')).status).toBe(1);
  });
});

describe('P8. property.report never / named / always; behaviour.expansionLimit', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  let op, f, p;
  beforeAll(async () => {
    op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const file = fixture((b, c) => {
      const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'code', report: 'never' });
      const note = b.property({ code: 'note', shape: 'literal', fhirType: 'string', report: 'named' });
      const cls = b.property({ code: 'class', shape: 'literal', fhirType: 'code', report: 'always' });
      b.literal(c.A, kind, 'product');
      b.literal(c.A, note, 'a note');
      b.literal(c.A, cls, 'K1');
      b.setBehaviour('expansionLimit', 2);
    });
    f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    p = await f.build(op, []);
  });
  afterAll(() => f.store.close());
  const lookup = async (props) => {
    const params = [];
    await p.extendLookup((await p.locate('A')).context, props, params);
    return params.map((x) => x.part.find((y) => y.name === 'code').valueCode);
  };

  test('never: not in $lookup (asked for or not), not on expansions, not a declared property; still a filter', async () => {
    expect(await lookup([])).not.toContain('kind');
    expect(await lookup(['kind'])).not.toContain('kind');
    expect(await lookup(['*'])).not.toContain('kind');
    expect((p.propertyDefinitions() || []).map((d) => d.code)).not.toContain('kind');
    expect(await p.properties((await p.locate('A')).context, ['kind'])).toEqual([]);
    const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
    expect(f.engine.evaluate(new Compiler({ store: f.store, dialect: {} }).filter('kind', '=', 'product')).size).toBe(1);
  });

  test('named: only when the request names it or asks for *, not by default; always: by default and on every expansion', async () => {
    expect(await lookup([])).not.toContain('note');
    expect(await lookup(['*'])).toContain('note');
    expect(await lookup(['note'])).toContain('note');
    expect(await lookup(['class'])).not.toContain('note');
    expect(await lookup([])).toContain('class');
    expect(p.mandatoryExpansionProperties()).toEqual(['class']);
  });

  test('a report value the builder does not know is refused', () => {
    const b = new TerminologyBuilder(path.join(dir, 'never3.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    expect(() => b.property({ code: 'x', shape: 'literal', fhirType: 'string', report: 'sometimes' })).toThrow(/bad report sometimes/);
  });

  test('expansionLimit: the provider\'s expandLimitation; absent: 0 (no limit); malformed: refused', () => {
    expect(p.expandLimitation()).toBe(2);
    withStore(fixture(), (S) => expect(S.behaviour.expansionLimit).toBe(0));
    expect(() => openStore(withMeta(fixture(), { 'behaviour.expansionLimit': '-1' }))).toThrow(/behaviour.expansionLimit = -1 is not a value/);
    expect(() => openStore(withMeta(fixture(), { 'behaviour.expansionLimit': '1.5' }))).toThrow(/behaviour.expansionLimit = 1.5 is not a value/);
  });
});

describe('P8b. an expansion of a system with expansionLimit takes the path that counts against it', () => {
  test('handlesSelecting is off where the file sets a limit', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    const { TestUtilities } = require('../test-utilities');
    const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    for (const [meta, want] of [[{}, true], [{ 'behaviour.expansionLimit': '3' }, false]]) {
      const f = new SqliteV2Factory(op.i18n, withMeta(fixture(), meta));
      await f.load();
      try { expect((await f.build(op, [])).handlesSelecting()).toBe(want); } finally { f.store.close(); }
    }
  });
});

describe('P8. RxNorm: which properties $lookup reports is catalog data (report), with the same answers as the rule it replaces', () => {
  const { importRxNormV2 } = require('../../tx/importers/import-rxnorm-v2.module');
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const conso = (cui, aui, sab, tty, str, sup = 'N') => [cui, 'ENG', '', '', '', '', '', aui, '', '', '', sab, tty, cui, str, '', sup, ''].join('|') + '|';
  const cuiRel = (cui1, rel, cui2, rela) => [cui1, '', 'CUI', rel, cui2, '', 'CUI', rela, '', '', 'RXNORM', '', '', '', 'N', ''].join('|') + '|';
  let op, file;
  beforeAll(async () => {
    op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const rrf = path.join(dir, 'rrf');
    fs.mkdirSync(rrf, { recursive: true });
    fs.writeFileSync(path.join(rrf, 'RXNCONSO.RRF'), [conso('100', '1001', 'RXNORM', 'SCD', 'drug a 10 MG Oral Tablet'), conso('100', '1004', 'RXNORM', 'SY', 'drug a tablet'),
      conso('200', '2001', 'RXNORM', 'IN', 'ingredient b'), conso('300', '3001', 'RXNORM', 'SBD', 'brand c 10 MG Oral Tablet')].join('\n') + '\n');
    fs.writeFileSync(path.join(rrf, 'RXNREL.RRF'), [cuiRel('200', 'RO', '100', 'has_ingredient'), cuiRel('100', 'RB', '300', 'tradename_of'),
      cuiRel('300', 'RN', '100', ''), cuiRel('100', 'RO', '200', 'ingredient_of'), cuiRel('100', 'RB', '200', 'ingredient_of')].join('\n') + '\n');
    fs.writeFileSync(path.join(rrf, 'RXNSTY.RRF'), ['100|T200|||A|', '200|T121|||A|', '300|T200|||A|'].join('\n') + '\n');
    file = path.join(dir, 'rx.db');
    await importRxNormV2({ source: rrf, dest: file, version: '01012026', overwrite: true, log: () => {} });
  });
  const lookups = async (f) => {
    const fac = new SqliteV2Factory(op.i18n, f);
    await fac.load();
    try {
      const p = await fac.build(op, []);
      const out = {};
      for (const code of ['100', '200', '300']) {
        for (const props of [[], ['*'], ['TTY'], ['SUPPRESS'], ['ingredient_of'], ['RB', 'tradename_of'], ['ingredient_of@RO']]) {
          const params = [];
          await p.extendLookup((await p.locate(code)).context, props, params);
          out[code + ' ' + props.join(',')] = params.map((x) => x.part.map((y) => y.valueCode || y.valueString).join('='));
        }
      }
      return out;
    } finally { fac.store.close(); }
  };

  test('the importer writes never on SUPPRESS and the @ codes, named on the relationships', () => {
    const db = new Database(file, { readonly: true });
    try {
      const r = Object.fromEntries(db.prepare('SELECT code, report FROM property').raw().all());
      expect(r.SUPPRESS).toBe('never');
      expect(r.TTY).toBeNull();
      expect(r.has_ingredient).toBe('named');
      expect(r.RO).toBe('named');
      expect(Object.entries(r).filter(([c]) => c.includes('@')).every(([, v]) => v === 'never')).toBe(true);
      expect(Object.keys(r).some((c) => c.includes('@'))).toBe(true);
    } finally { db.close(); }
  });

  test('$lookup answers from the catalog: TTY, STY, SAB by default; relationships by name or *; SUPPRESS and @ codes never', async () => {
    const a = await lookups(file);
    expect(a['100 ']).toEqual(['TTY=SCD', 'TTY=SY', 'STY=T200', 'SAB=RXNORM']);
    expect(a['200 *']).toEqual(['TTY=IN', 'STY=T121', 'SAB=RXNORM', 'ingredient_of=100']);
    expect(a['200 ']).toEqual(['TTY=IN', 'STY=T121', 'SAB=RXNORM']);
    expect(a['100 SUPPRESS']).toEqual([]);
    expect(a['200 ingredient_of@RO']).toEqual([]);
    expect(a['300 RB,tradename_of']).toEqual(['tradename_of=100']);
  });
});

describe('behaviour.lookupDesignationCode: each designation again, coded by an item literal', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  let op;
  beforeAll(async () => { op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions())); });
  const build = (set) => fixture((b, c) => {
    const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'code', filterable: false, report: 'never' });
    b.literal(b.item(c.C, { language: 'en', use: { system: 'u', code: 'short' }, text: 'cherry' }), kind, 'short');
    b.literal(b.item(c.C, { language: 'en', use: { system: 'u', code: 'long' }, text: 'a cherry tree' }), kind, 'long');
    b.item(c.C, { language: 'en', use: { system: 'u', code: 'syn' }, text: 'no kind' });
    if (set) b.setBehaviour('lookupDesignationCode', 'kind');
  });
  const lookup = async (file, props) => {
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try {
      const p = await f.build(op, []);
      const params = [];
      await p.extendLookup((await p.locate('C')).context, props, params);
      return params.filter((x) => x.name === 'designation').map((x) => x.part.map((y) => y.valueCode || y.valueString).join('|'));
    } finally { f.store.close(); }
  };

  test('set: the designations with the literal, coded by its value, by default and when designation is asked for', async () => {
    const f = build(true);
    expect(await lookup(f, [])).toEqual(['short|cherry|en', 'long|a cherry tree|en']);
    expect(await lookup(f, ['designation'])).toEqual(['short|cherry|en', 'long|a cherry tree|en']);
    expect(await lookup(f, ['parent'])).toEqual([]);
  });

  test('absent (default null): none', async () => {
    expect(await lookup(build(false), [])).toEqual([]);
    expect(() => openStore(withMeta(build(false), { 'behaviour.lookupDesignationCode': '3' }))).toThrow(/lookupDesignationCode = 3 is not a value/);
    expect(() => openStore(withMeta(build(false), { 'behaviour.lookupDesignationCode': '"parent"' }))).toThrow(/lookupDesignationCode parent is not a literal property/);
    expect(() => openStore(withMeta(build(false), { 'behaviour.lookupDesignationCode': '"nothing"' }))).toThrow(/is not a literal property/);
  });
});

describe('behaviour.lookupCopyright', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  test('$lookup lists the resource\'s copyright as a property; set without one, the file is refused; absent, none', async () => {
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const withCopyright = fixture((b) => { b.systems[0].resource = { resourceType: 'CodeSystem', copyright: 'A synthetic notice' }; b.setBehaviour('lookupCopyright', true); });
    const f = new SqliteV2Factory(op.i18n, withCopyright);
    await f.load();
    try {
      const p = await f.build(op, []);
      const params = [];
      await p.extendLookup((await p.locate('A')).context, [], params);
      const cr = params.filter((x) => x.part[0].valueCode === 'copyright').map((x) => x.part[1].valueString);
      expect(cr).toEqual(['A synthetic notice']);
    } finally { f.store.close(); }
    expect(() => openStore(withMeta(fixture(), { 'behaviour.lookupCopyright': 'true' }))).toThrow(/lookupCopyright without code_system.resource.copyright/);
    withStore(fixture(), (S) => expect(S.copyright).toBeNull());
  });
});

describe('P9a/P9b. reported names, extra asked-for names, boolean values; the status literal', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const { checkContracts } = require('../../tx/importers/sqlite-v2/builder');
  let op, file, f, p;
  beforeAll(async () => {
    op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    file = fixture((b, c) => {
      const mod = b.property({ code: 'mod', shape: 'link', alsoAskedAs: ['module'] });
      const def = b.property({ code: 'defStatus', shape: 'link', reportedAs: 'fullyDefined', trueValue: 'B', report: 'named' });
      const st = b.property({ code: 'state', shape: 'literal', fhirType: 'string', role: 'status' });
      b.link(c.A, mod, c.root);
      b.link(c.A, def, c.B);
      b.link(c.C, def, c.X);
      b.literal(c.A, st, 'TRIAL');
    });
    f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    p = await f.build(op, []);
  });
  afterAll(() => f.store.close());
  const lookup = async (code, props) => {
    const params = [];
    await p.extendLookup((await p.locate(code)).context, props, params);
    return params.map((x) => x.part[0].valueCode + '=' + JSON.stringify(x.part[1].valueCode ?? x.part[1].valueString ?? x.part[1].valueBoolean));
  };

  test('reported_as: reported and asked for under that name; true_value: a boolean; named: by name or *, not by default', async () => {
    expect(await lookup('A', [])).not.toContain('fullyDefined=true');
    expect(await lookup('A', ['fullyDefined'])).toEqual(['fullyDefined=true']);
    expect(await lookup('C', ['fullyDefined'])).toEqual(['fullyDefined=false']);
    expect(await lookup('A', ['*'])).toContain('fullyDefined=true');
    expect(await lookup('A', ['defStatus'])).toEqual([]);
  });

  test('also_asked_as: asked for by the extra name, still reported under its own', async () => {
    expect(await lookup('A', ['module'])).toEqual(['mod="root"']);
    expect(await lookup('A', ['mod'])).toEqual(['mod="root"']);
    expect(await lookup('A', [])).toContain('mod="root"');
  });

  test('role status: getStatus reads the literal, $lookup lists it by default under its name', async () => {
    expect(await p.getStatus((await p.locate('A')).context)).toBe('TRIAL');
    expect(await p.getStatus((await p.locate('B')).context)).toBeNull();
    expect(await lookup('A', [])).toContain('state="TRIAL"');
    expect(f.store.statusProp.code).toBe('state');
  });

  test('at most one status property (builder contract, reader check); a malformed also_asked_as is refused', () => {
    const two = path.join(dir, 'two-status.db');
    fs.copyFileSync(file, two);
    const w = new Database(two);
    w.exec("UPDATE property SET role = 'status' WHERE code = 'colour'");
    expect(() => checkContracts(w)).toThrow(/more than one property with role status/);
    w.close();
    expect(() => openStore(two)).toThrow(/more than one property with role status/);
    const bad = path.join(dir, 'bad-asked.db');
    fs.copyFileSync(file, bad);
    const w2 = new Database(bad);
    w2.exec("UPDATE property SET also_asked_as = '\"module\"' WHERE code = 'mod'");
    w2.close();
    expect(() => openStore(bad)).toThrow(/also_asked_as "module", not a list of names/);
    const b = new TerminologyBuilder(path.join(dir, 'never4.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    expect(() => b.property({ code: 's', shape: 'link', role: 'status' })).toThrow(/status role is for a literal/);
  });
});

describe('P9e. the text search and its tie order are file data', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const ti = require('../../tx/sqlite-v2/text-index');
  let i18n;
  beforeAll(async () => { i18n = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions())).i18n; });
  // three concepts whose displays tie for "tree": codes, displays and ids in different orders
  const ties = (meta = {}) => {
    const dest = path.join(dir, `t${++seq}.db`);
    const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/ties', version: '1' });
    b.setMeta('ix.ix_word.names', { display: 'en' });
    for (const [k, v] of Object.entries(meta)) b.setMeta(k, v);
    b.concept('m', { display: 'tree z' });
    b.concept('a', { display: 'tree y' });
    b.concept('z', { display: 'tree x' });
    b.finish();
    return dest;
  };

  test('behaviour.textSearch names the search (registry by name); a name this server does not implement refuses the file', async () => {
    expect(ti.textSearchMode(null, 'f')).toBeNull();
    expect(ti.textSearchMode('loinc', 'f')).toBe('display');
    expect(ti.textSearchMode('snomed', 'f')).toBe('designation');
    expect(ti.textSearchMode('rxnorm', 'f')).toBe('rxnorm');
    // icd11 is a search another reader implements; this one does not
    await expect(new SqliteV2Factory(i18n, withMeta(fixture(), { 'behaviour.textSearch': '"icd11"' })).load()).rejects.toThrow(/its text search is icd11 .* does not implement/);
    const f = withMeta(fixture(), { 'behaviour.textSearch': '"bm25"' });
    await expect(new SqliteV2Factory(i18n, f).load()).rejects.toThrow(/its text search is bm25 \(behaviour.textSearch\), which this server does not implement/);
    const g = new SqliteV2Factory(i18n, withMeta(fixture(), { 'behaviour.textSearch': '"loinc"' }));
    await g.load();
    try { expect(g.searchMode).toBe('display'); } finally { g.store.close(); }
  });

  test('searchTieBreak: code, display; absent: concept id', () => {
    const order = (meta) => withStore(ties(meta), (S) => Array.from(ti.genericTextSearch(S, 'tree', 'en', 'en').ids).map((id) => S.conceptRows([id]).get(id).code));
    const byId = withStore(ties(), (S) => ['m', 'a', 'z'].sort((x, y) => S.idOf(x) - S.idOf(y)));
    expect(order({})).toEqual(byId);
    expect(order({ searchTieBreak: 'code' })).toEqual(['a', 'm', 'z']);
    expect(order({ searchTieBreak: 'display' })).toEqual(['z', 'a', 'm']);
    // code-length: numeric order for numeric codes (binary text would put 100 before 9)
    const numeric = (meta) => {
      const dest = path.join(dir, `n${++seq}.db`);
      const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
      b.codeSystem({ uri: 'http://example.org/numeric', version: '1' });
      b.setMeta('ix.ix_word.names', { display: 'en' });
      for (const [k, v] of Object.entries(meta)) b.setMeta(k, v);
      for (const [c, d] of [['100', 'tree x'], ['9', 'tree y'], ['20', 'tree z']]) b.concept(c, { display: d });
      b.finish();
      return withStore(dest, (S) => Array.from(ti.genericTextSearch(S, 'tree', 'en', 'en').ids).map((id) => S.conceptRows([id]).get(id).code));
    };
    expect(numeric({ searchTieBreak: 'code-length' })).toEqual(['9', '20', '100']);
    expect(numeric({ searchTieBreak: 'code' })).toEqual(['100', '20', '9']);
    expect(() => openStore(withMeta(ties(), { searchTieBreak: 'random' }))).toThrow(/meta searchTieBreak = random is not a value/);
  });
});

describe('property.named_links: links read only where the property is named', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  test('$lookup leaves the links out unless the property is asked for; its literals as usual; the old file key is unknown', async () => {
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    // (the old file key is unknown to the builder too, so it is added to the built file)
    const file = withMeta(fixture((b, c) => {
      const size = b.property({ code: 'size', shape: 'both', fhirType: 'string', namedLinks: true });
      b.link(c.A, size, c.B);
      b.literal(c.A, size, 'large');
    }), { 'behaviour.lookupSkipsMixedLinks': 'true' });
    const db = new Database(file, { readonly: true });
    try { expect(db.prepare("SELECT named_links FROM property WHERE code = 'size'").pluck().get()).toBe(1); } finally { db.close(); }
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try {
      expect(f.store.behaviour.lookupSkipsMixedLinks).toBeUndefined();
      const p = await f.build(op, []);
      const lookup = async (props) => {
        const params = [];
        await p.extendLookup((await p.locate('A')).context, props, params);
        return params.map((x) => x.part[0].valueCode + '=' + (x.part[1].valueCode || x.part[1].valueString)).filter((x) => x.startsWith('size'));
      };
      expect(await lookup([])).toEqual(['size=large']);
      expect(f.store.linksFrom([f.store.idOf('A')]).some((l) => l.p === f.store.catalog.get('size').id)).toBe(false);
      expect(f.store.linksFrom([f.store.idOf('A')], new Set([f.store.catalog.get('size').id])).length).toBe(1);
    } finally { f.store.close(); }
  });
});

describe('a catalog without the reporting columns is refused', () => {
  test('a property table lacking reported_as / also_asked_as / true_value / named_links: upgrade it', () => {
    const f = withMeta(fixture(), {});
    const w = new Database(f);
    w.exec('ALTER TABLE property DROP COLUMN true_value; ALTER TABLE property DROP COLUMN named_links');
    w.close();
    expect(() => openStore(f)).toThrow(/built before the catalog columns true_value, named_links existed: rebuild it with the importers, or upgrade it/);
  });
});

describe('behaviour.domain: the concepts answers select', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
  test('a filter, the whole system and the count select only the concepts with the property', async () => {
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const file = fixture((b, c) => {
      const live = b.property({ code: 'live', shape: 'literal', fhirType: 'code', filterable: false });
      for (const k of ['root', 'A', 'X']) b.literal(c[k], live, 'Y');
      b.setBehaviour('domain', 'live');
    });
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try {
      const S = f.store;
      const codes = (bm) => bm.toArray().map((id) => S.conceptRows([id]).get(id).code).sort();
      expect(codes(S.domain())).toEqual(['A', 'X', 'root']);
      const p = await f.build(op, []);
      expect(p.totalCount()).toBe(3);
      expect((await p.iteratorAll()).ids.length).toBe(3);
      const c = new Compiler({ store: S, dialect: {} });
      expect(codes(f.engine.evaluate(c.domain(c.filter('concept', 'is-a', 'root'))))).toEqual(['A', 'root']);
    } finally { f.store.close(); }
    withStore(fixture(), (S) => expect(S.domain()).toBeNull());
    expect(() => openStore(withMeta(fixture(), { 'behaviour.domain': '"nothing"' }))).toThrow(/behaviour.domain nothing is not a property of the catalog/);
  });
});

describe('R3-3. item_use.reported_as: an item use reported as a property', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const { Designations } = require('../../tx/library/designations');
  test('its active items are a $lookup property (by default, by name, *), not designations; at most one; the column is required', async () => {
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const file = fixture((b, c) => {
      b.item(c.A, { language: 'en', use: { system: 'u', code: 'REL' }, text: 'fruit; orchard' });
      b.item(c.A, { language: 'en', use: { system: 'u', code: 'REL' }, text: 'withdrawn words', active: false });
      b.reportUseAs('REL', 'relatedNames');
    });
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try {
      const p = await f.build(op, []);
      const ctx = (await p.locate('A')).context;
      const ds = new Designations(op.i18n.languageDefinitions);
      await p.designations(ctx, ds);
      expect(ds.designations.map((d) => d.value)).not.toContain('fruit; orchard');
      const lookup = async (props) => {
        const params = [];
        await p.extendLookup((await p.locate('A')).context, props, params);
        return params.filter((x) => x.part[0].valueCode === 'relatedNames').map((x) => x.part[1].valueString);
      };
      expect(await lookup([])).toEqual(['fruit; orchard']);
      expect(await lookup(['relatedNames'])).toEqual(['fruit; orchard']);
      expect(await lookup(['*'])).toEqual(['fruit; orchard']);
      expect(await lookup(['colour'])).toEqual([]);
    } finally { f.store.close(); }
    const two = withMeta(file, {});
    const w = new Database(two);
    w.exec("UPDATE item_use SET reported_as = 'x' WHERE reported_as IS NULL");
    w.close();
    expect(() => openStore(two)).toThrow(/more than one item use with reported_as/);
    const old = withMeta(file, {});
    const w2 = new Database(old);
    w2.exec('ALTER TABLE item_use DROP COLUMN reported_as');
    w2.close();
    expect(() => openStore(old)).toThrow(/built before the item_use columns reported_as existed/);
  });
});

describe('R3-5a. behaviour.lookupOrder', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const names = async (meta) => {
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const file = withMeta(fixture((b, c) => {
      const site = b.property({ code: 'site', shape: 'link' });
      const size = b.property({ code: 'size', shape: 'literal', fhirType: 'string' });
      b.link(c.A, site, c.C);
      b.link(c.A, site, c.B);
      b.literal(c.A, size, 'big');
    }), meta);
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try {
      const p = await f.build(op, []);
      const params = [];
      await p.extendLookup((await p.locate('A')).context, [], params);
      return params.map((x) => x.part[0].valueCode + '=' + (x.part[1].valueCode || x.part[1].valueString));
    } finally { f.store.close(); }
  };
  test('ranks by name, concept-valued, other; ties as listed or byCode; absent: as listed', async () => {
    const plain = await names({});
    expect(plain).toEqual(['parent=root', 'site=B', 'site=C', 'colour=red', 'size=big']);
    expect(await names({ 'behaviour.lookupOrder': JSON.stringify({ ranks: { size: 0, colour: 1 }, other: 2 }) }))
      .toEqual(['size=big', 'colour=red', 'parent=root', 'site=B', 'site=C']);
    expect(await names({ 'behaviour.lookupOrder': JSON.stringify({ ranks: { parent: 3 }, concept: 0, other: 1 }) }))
      .toEqual(['site=B', 'site=C', 'colour=red', 'size=big', 'parent=root']);
    expect(await names({ 'behaviour.lookupOrder': JSON.stringify({ ranks: {}, other: 0, byCode: true }) }))
      .toEqual(['colour=red', 'parent=root', 'site=B', 'site=C', 'size=big']);
    expect(() => openStore(withMeta(fixture(), { 'behaviour.lookupOrder': '{"ranks": {}}' }))).toThrow(/lookupOrder = .* is not a value/);
  });
});

describe('R3-5b. behaviour.implicitMaps', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  test('maps {base}{key} over the mapping rows: found, offered for a code that has a row, listed by $lookup under the key; used refused', async () => {
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const file = fixture((b, c) => {
      b.mapping(c.A, { system: 'http://example.org/other', code: 'O-1', display: 'other one', relationship: 'equivalent' });
      b.setBehaviour('implicitMaps', { base: 'http://example.org/cm/', maps: [['http://example.org/other', 'other']] });
    });
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try {
      const cm = await f.findImplicitConceptMap('http://example.org/cm/other');
      expect(cm.jsonObj.url).toBe('http://example.org/cm/other');
      expect(await f.findImplicitConceptMap('http://example.org/cm/none')).toBeNull();
      const found = [];
      await f.findImplicitConceptMaps(found, 'http://example.org/cs', '1', 'http://example.org/other', 'A');
      expect(found.map((m) => m.jsonObj.url)).toEqual(['http://example.org/cm/other']);
      const none = [];
      await f.findImplicitConceptMaps(none, 'http://example.org/cs', '1', 'http://example.org/other', 'B');
      expect(none).toEqual([]);
      const p = await f.build(op, []);
      const params = [];
      await p.extendLookup((await p.locate('A')).context, [], params);
      expect(params.filter((x) => x.part[0].valueCode === 'other').map((x) => x.part[1].valueCoding.code)).toEqual(['O-1']);
    } finally { f.store.close(); }
    expect(() => openStore(withMeta(fixture(), { 'behaviour.implicitMaps': '{"base": "u/", "maps": [], "used": "to-"}' }))).toThrow(/implicitMaps.used is set/);
  });
});

describe('R3-5c. partial versions by versionAlgorithm', () => {
  test('url: the edition URI before /version/; any other algorithm: none', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    const { TestUtilities } = require('../test-utilities');
    const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const partial = async (version, algorithm) => {
      const dest = path.join(dir, `pv${++seq}.db`);
      const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
      b.codeSystem({ uri: 'http://example.org/pv', version });
      b.concept('a');
      if (algorithm) b.setBehaviour('versionAlgorithm', algorithm);
      b.finish();
      const f = new SqliteV2Factory(op.i18n, dest);
      await f.load();
      try { return f.getPartialVersion(); } finally { f.store.close(); }
    };
    expect(await partial('http://example.org/pv/1/version/20260101', 'url')).toBe('http://example.org/pv/1');
    expect(await partial('http://example.org/pv/1', 'url')).toBeNull();
    expect(await partial('http://example.org/pv/1/version/20260101', null)).toBeNull();
    expect(await partial('1.2.3', 'semver')).toBeNull();
  });
});

describe('catalog id and name from code_system.resource', () => {
  test('the stored id as it is is the CodeSystem id (x-...); its name the catalog name; none without an id', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    const { TestUtilities } = require('../test-utilities');
    const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const load = async (file) => { const f = new SqliteV2Factory(op.i18n, file); await f.load(); return f; };
    const a = await load(fixture((b) => { b.systems[0].resource = { resourceType: 'CodeSystem', id: 'x-example-1', name: 'EX 1' }; }));
    const n = await load(fixture());
    try {
      expect('x-' + a.id()).toBe('x-example-1');
      expect(a.name()).toBe('EX 1');
      expect(n.id()).toBeNull();
      expect(n.name()).toBe('Example');
    } finally { a.store.close(); n.store.close(); }
  });
});

describe('R3-10. item_use.role', () => {
  test('a use with role name is a display use; an unknown role or a file without the column is refused', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    const { TestUtilities } = require('../test-utilities');
    const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const file = fixture((b) => b.setUseRole('syn', 'name'));
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try {
      const p = await f.build(op, []);
      expect(p.isDisplay({ use: { system: 'http://example.org/use', code: 'syn' } })).toBe(true);
      expect(p.isDisplay({ use: { system: 'http://example.org/use', code: 'other' } })).toBe(false);
      expect(p.isDisplay({})).toBe(false);
    } finally { f.store.close(); }
    const bad = withMeta(file, {});
    const w = new Database(bad);
    w.exec("UPDATE item_use SET role = 'preferred'");
    w.close();
    expect(() => openStore(bad)).toThrow(/has role preferred/);
    const old = withMeta(file, {});
    const w2 = new Database(old);
    w2.exec('ALTER TABLE item_use DROP COLUMN role');
    w2.close();
    expect(() => openStore(old)).toThrow(/built before the item_use columns role existed/);
  });
});

describe('R3-8. answer facts as behaviour keys', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const { Designations } = require('../../tx/library/designations');
  const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
  let op;
  beforeAll(async () => { op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions())); });
  const base = (extra) => fixture((b, c) => {
    b.item(c.A, { language: 'en', text: 'display A' }); // no use, equal to the display
    b.item(c.A, { kind: 1, text: 'a text definition', preferred: true });
    b.setUseRole('syn', 'synonym');
    if (extra) extra(b, c);
  });
  const withF = async (file, fn) => {
    const f = new SqliteV2Factory(op.i18n, file);
    await f.load();
    try { return await fn(f, await f.build(op, [])); } finally { f.store.close(); }
  };
  const desigs = async (p, code) => {
    const ds = new Designations(op.i18n.languageDefinitions);
    await p.designations((await p.locate(code)).context, ds);
    return ds.designations.map((d) => d.value);
  };
  const codes = (f, node) => f.engine.evaluate(node).toArray().map((id) => f.store.conceptRows([id]).get(id).code).sort();

  test('defaults: the display first (an item equal to it not repeated), inactive items left out, generalizes keeps the concept, definitions reported, whole system listed', async () => {
    const file = base((b, c) => b.item(c.B, { language: 'en', use: { system: 'u', code: 'syn' }, text: 'old banana', active: false }));
    await withF(file, async (f, p) => {
      expect(await desigs(p, 'A')).toEqual(['display A', 'apple tree', 'Apfelbaum']);
      expect(await desigs(p, 'B')).not.toContain('old banana');
      expect(await p.definition((await p.locate('A')).context)).toBe('a text definition');
      const c = new Compiler({ store: f.store, dialect: {} });
      expect(codes(f, c.filter('concept', 'generalizes', 'A'))).toEqual(['A', 'root']);
      expect(codes(f, c.include({ system: f.store.system }).parts[0].node)).toEqual(['A', 'B', 'C', 'X', 'root']);
      expect(codes(f, c.filter('display', 'regex', 'display .*'))).toEqual(['A', 'B', 'C', 'X', 'root']);
    });
  });

  test('displayDesignation, inactiveDesignations, plainDesignationIsDisplay', async () => {
    const extra = (b, c) => b.item(c.B, { language: 'en', use: { system: 'u', code: 'syn' }, text: 'old banana', active: false });
    await withF(withMeta(base(extra), { 'behaviour.displayDesignation': '"distinct"', 'behaviour.inactiveDesignations': '"status"' }), async (f, p) => {
      expect(await desigs(p, 'A')).toEqual(['display A', 'apple tree', 'Apfelbaum', 'display A']);
      expect(await desigs(p, 'B')).toContain('old banana');
    });
    await withF(withMeta(base(extra), { 'behaviour.displayDesignation': '"first"', 'behaviour.inactiveDesignations': '"plain"' }), async (f, p) => {
      expect(await desigs(p, 'A')).toEqual(['display A', 'apple tree', 'Apfelbaum']);
    });
    await withF(withMeta(base(), { 'behaviour.plainDesignationIsDisplay': 'true', 'behaviour.displayDesignation': '"none"' }), async (f, p) => {
      expect(await desigs(p, 'A')).toEqual(['apple tree', 'Apfelbaum']);
    });
    await withF(withMeta(base(), { 'behaviour.displayDesignation': '"none"' }), async (f, p) => {
      expect(await desigs(p, 'A')).toEqual(['apple tree', 'Apfelbaum', 'display A']);
    });
  });

  test('generalizesExcludesSelf, wholeActiveOnly, wholeSystem, lookupDefinition, displayRegex', async () => {
    await withF(withMeta(base(), { 'behaviour.generalizesExcludesSelf': 'true', 'behaviour.wholeActiveOnly': 'true', 'behaviour.lookupDefinition': 'false',
      'behaviour.displayRegex': '"designations"' }), async (f, p) => {
      const c = new Compiler({ store: f.store, dialect: {}, lang: 'en' });
      expect(codes(f, c.filter('concept', 'generalizes', 'A'))).toEqual(['root']);
      expect(codes(f, c.include({ system: f.store.system }).parts[0].node)).toEqual(['A', 'B', 'C', 'root']);
      expect(await p.definition((await p.locate('A')).context)).toBeNull();
      // display regex over the designations of synonym / fsn uses, not the display
      expect(codes(f, c.filter('display', 'regex', 'apple.*'))).toEqual(['A']);
      expect(codes(f, c.filter('display', 'regex', 'display A'))).toEqual([]);
    });
    await withF(withMeta(base(), { 'behaviour.wholeSystem': '"empty"' }), async (f) => {
      expect(codes(f, new Compiler({ store: f.store, dialect: {} }).include({ system: f.store.system }).parts[0].node)).toEqual([]);
    });
    await withF(withMeta(base(), { 'behaviour.wholeSystem': '"refuse"' }), async (f) => {
      expect(() => new Compiler({ store: f.store, dialect: {} }).include({ system: f.store.system })).toThrow(/cannot be expanded as a whole/);
    });
  });

  test('locateMessage, versionFormat; keepDuplicateDesignations refused; malformed values refused', async () => {
    await withF(withMeta(base(), { 'behaviour.locateMessage': '"No code {code}"', 'behaviour.filterLocateMessage': '"No code {code} here"',
      'behaviour.filterCheckMessage': '"{code} is not selected"', 'behaviour.versionFormat': '"MMDDYYYY"' }), async (f, p) => {
      expect((await p.locate('ZZ')).message).toBe('No code ZZ');
      expect(await p._filterLocate(null, null, 'ZZ')).toBe('No code ZZ here');
      expect(await p._filterLocate(null, { ids: [] }, 'A')).toBe('A is not selected');
      expect(f.describeVersion('03022026')).toBe(require('../../library/utils/utilities').formatDateMMDDYYYY('03022026'));
    });
    expect(() => openStore(withMeta(base(), { 'behaviour.keepDuplicateDesignations': 'true' }))).toThrow(/keepDuplicateDesignations is set/);
    for (const [k, v] of [['locateMessage', '"no placeholder"'], ['versionFormat', '"YYYY"'], ['wholeSystem', '"some"'], ['displayDesignation', '"all"']]) {
      expect(() => openStore(withMeta(base(), { ['behaviour.' + k]: v }))).toThrow(/is not a value/);
    }
  });
});

describe('R3-9. deprecatedStatus, declaresProperties, implicitValueSets; the system order written by the importer', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  let op;
  beforeAll(async () => { op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions())); });
  const load = async (file) => { const f = new SqliteV2Factory(op.i18n, file); await f.load(); return f; };
  test('deprecated: a status listed in deprecatedStatus; declaresProperties false: no property definitions', async () => {
    const file = fixture((b, c) => {
      const st = b.property({ code: 'status', shape: 'literal', fhirType: 'code', role: 'status', report: 'never', filterable: false });
      b.literal(c.X, st, 'retired');
      b.literal(c.A, st, 'trial');
      b.setBehaviour('deprecatedStatus', ['retired']);
      b.setBehaviour('declaresProperties', false);
    });
    const f = await load(file);
    try {
      const p = await f.build(op, []);
      expect(await p.isDeprecated((await p.locate('X')).context)).toBe(true);
      expect(await p.isDeprecated((await p.locate('A')).context)).toBe(false);
      expect(p.propertyDefinitions()).toBeNull();
    } finally { f.store.close(); }
    const g = await load(fixture());
    try { expect((await g.build(op, [])).propertyDefinitions().length).toBeGreaterThan(0); } finally { g.store.close(); }
  });
  test('implicitValueSets: a URL grammar this reader does not implement refuses the file', async () => {
    await expect(load(withMeta(fixture(), { 'behaviour.implicitValueSets': '"omop"' }))).rejects.toThrow(/implicit value sets are omop .* does not implement/);
    await expect(load(withMeta(fixture(), { 'behaviour.implicitValueSets': '"snomed"' }))).rejects.toThrow(/implicit value sets are snomed/);
    const f = await load(withMeta(fixture(), { 'behaviour.implicitValueSets': '"loinc"' }));
    f.store.close();
  });
  test('the index builder computes no order: a file stating a stored expansion order without one breaks a contract', () => {
    const b = new TerminologyBuilder(path.join(dir, 'noorder.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://www.nlm.nih.gov/research/umls/rxnorm', version: '1' });
    b.concept('1');
    b.setBehaviour('expansionOrder', 'stored');
    expect(() => b.finish()).toThrow(/contract: behaviour.expansionOrder "stored" without ix_order rank and ids/);
  });
});

describe('R3-10. property filter and presentation facts', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
  let op;
  beforeAll(async () => { op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions())); });
  const file = () => fixture((b, c) => {
    const tty = b.property({ code: 'TTY', shape: 'literal', fhirType: 'code', nameAnyCase: true });
    const st = b.property({ code: 'state', shape: 'literal', fhirType: 'string', defaultValue: 'none' });
    const site = b.property({ code: 'site', shape: 'link', matchDisplay: true, alsoAskedAs: ['place'], presentation: { value: 'display', parts: ['partCode'] } });
    const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'string', presentation: { value: 'string', parts: ['code-display'] }, display: 'Kind' });
    b.literal(c.A, tty, 'SCD');
    b.literal(c.B, st, 'done');
    b.link(c.A, site, c.C);
    b.literal(c.A, kind, 'k1');
  });
  test('name_any_case and also_asked_as name a property; default_value; match_display', async () => {
    const f = new SqliteV2Factory(op.i18n, file());
    await f.load();
    try {
      const c = new Compiler({ store: f.store, dialect: {} });
      const codes = (n) => f.engine.evaluate(n).toArray().map((id) => f.store.conceptRows([id]).get(id).code).sort();
      expect(codes(c.filter('tty', '=', 'SCD'))).toEqual(['A']);
      expect(codes(c.filter('place', '=', 'C'))).toEqual(['A']);
      expect(codes(c.filter('site', '=', 'display C'))).toEqual(['A']);
      expect(codes(c.filter('state', '=', 'none'))).toEqual(['A', 'C', 'X', 'root']);
      expect(codes(c.filter('state', '=', 'done'))).toEqual(['B']);
      const p = await f.build(op, []);
      const params = [];
      await p.extendLookup((await p.locate('A')).context, ['site', 'kind'], params);
      expect(params.map((x) => x.part)).toEqual([
        [{ name: 'code', valueCode: 'site' }, { name: 'value', valueString: 'display C' }, { name: 'partCode', valueCode: 'C' }],
        [{ name: 'code', valueCode: 'kind' }, { name: 'value', valueString: 'k1' }, { name: 'code-display', valueString: 'Kind' }]]);
    } finally { f.store.close(); }
  });
  test('a malformed presentation, or a catalog without the columns, is refused', () => {
    const f = file();
    const bad = withMeta(f, {});
    const w = new Database(bad);
    w.exec(`UPDATE property SET presentation = '{"value": "upper"}' WHERE code = 'kind'`);
    w.close();
    expect(() => openStore(bad)).toThrow(/property kind has presentation/);
    const old = withMeta(f, {});
    const w2 = new Database(old);
    w2.exec('ALTER TABLE property DROP COLUMN presentation');
    w2.close();
    expect(() => openStore(old)).toThrow(/built before the catalog columns presentation existed/);
  });
});

describe('R3-11. listed filters over a stored property; concept in a relation; no hierarchy', () => {
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
  const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
  test('behaviour.filters property and where; concept in X: the members of the relation X defines', () => {
    const file = fixture((b, c) => {
      const std = b.property({ code: 'standard', shape: 'literal', fhirType: 'code' });
      b.literal(c.A, std, 'S');
      b.literal(c.B, std, 'S');
      const set = b.property({ code: 'C', shape: 'record', concept: c.C, fields: [] });
      b.record(set, c.A, { fields: [] });
      b.record(set, c.X, { fields: [] });
      b.setBehaviour('filters', [{ code: 'tint', operator: ['=', 'in'], property: 'colour', where: { standard: 'S' } }, { code: 'concept', operator: ['in'] }]);
    });
    withStore(file, (S) => {
      const c = new Compiler({ store: S, dialect: {} });
      const { Engine } = require('../../tx/sqlite-v2/engine/engine');
      const codes = (n) => new Engine(S).evaluate(n).toArray().map((id) => S.conceptRows([id]).get(id).code).sort();
      expect(codes(c.filter('tint', '=', 'red'))).toEqual(['A']);
      expect(codes(c.filter('tint', 'in', 'red,blue'))).toEqual(['A', 'B']);
      expect(codes(c.filter('concept', 'in', 'C,B'))).toEqual(['A', 'B', 'X']);
    });
  });
  test('a file with no hierarchy property: not-subsumed, even for the same code; no ancestors', async () => {
    const op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
    const dest = path.join(dir, 'flat.db');
    const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/flat', version: '1' });
    b.concept('a');
    b.concept('b');
    b.finish();
    const f = new SqliteV2Factory(op.i18n, dest);
    await f.load();
    try {
      const p = await f.build(op, []);
      expect(await p.subsumesTest('a', 'a')).toBe('not-subsumed');
      expect(await p.subsumesTest('a', 'b')).toBe('not-subsumed');
      expect([...(await p.ancestorsOf('a'))]).toEqual([]);
    } finally { f.store.close(); }
  });
});
