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
