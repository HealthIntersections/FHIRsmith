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
      expect(S.identifierText).toBe(true);
      expect(S.identifierAsCode('123').code).toBe('B');
      expect(S.identifierAsCode('00123').code).toBe('A');
      const def = S.catalog.get('alias');
      expect(S.subjectsOfIdentifiers(def, ['123', '456', '00123'])).toEqual([S.idOf('A'), S.idOf('B'), S.idOf('C')].sort((a, b) => a - b));
      expect(S.subjectsOfIdentifiers(def, [456])).toEqual([S.idOf('C')]);
    });
  });

  test('without identifier-text a reader keeps the older typing (and an integer through json_each misses a text value)', () => {
    const old = withMeta(file, { requires: null });
    withStore(old, (S) => {
      expect(S.identifierText).toBe(false);
      expect(S.subjectsOfIdentifiers(S.catalog.get('alias'), ['456'])).toEqual([]);
      expect(S.subjectsOfIdentifiers(S.catalog.get('alias'), ['00123'])).toEqual([S.idOf('A')]);
    });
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

  test('items.conceptsWith: only the items of concepts with a row of that property; items.language: every item under it', () => {
    expect(names(rich({ items: { conceptsWith: 'FLAG', language: 'en' } }))).toEqual([['B', 'en', 'banana tree'], ['B', 'en', 'banana tree']]);
    expect(names(rich({ items: { conceptsWith: 'NO-SUCH-PROPERTY' } }))).toEqual([]);
    expect(new Set(names(rich({ items: { language: 'fr' } })).map((r) => r[1]))).toEqual(new Set(['fr']));
  });

  test('a file without ix.ix_word.names: none for a system the format had no selection for; the legacy one for SNOMED CT, LOINC, RxNorm', () => {
    expect(names(withMeta(rich({ items: {} }), { 'ix.ix_word.names': null }))).toEqual([]);
    expect(ti.LEGACY_NAMES['http://loinc.org']).toEqual({ display: 'en', items: { excludeUses: ['RELATEDNAMES2'] } });
    const sct = fixture((b) => b.setMeta('ix.ix_word.names', { items: { active: true, designations: true }, counts: true }), { uri: 'http://snomed.info/sct' });
    const legacy = withMeta(sct, { 'ix.ix_word.names': null });
    expect(names(legacy)).toEqual(names(sct));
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
  });

  test('a malformed selection is refused', () => {
    const f = rich({ items: {} });
    expect(() => openStore(withMeta(f, { 'ix.ix_word.names': '{"items": {"active": "yes"}}' }))).toThrow(/meta ix.ix_word.names = .* is not a value/);
    expect(() => openStore(withMeta(f, { 'ix.ix_word.names': '{"scope": "snomed"}' }))).toThrow(/meta ix.ix_word.names = .* is not a value/);
  });
});
