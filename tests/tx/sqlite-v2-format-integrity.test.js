'use strict';

// The file-level rules of the terminology format (tx/sqlite-v2/README.md): the closed meta key list
// and `requires`, files written before `requires`, the integrity facts checked at open, the word
// index facts (scope, stemmers, the little-endian counts row), text identifier values, the grammar a
// reader implements, and the contracts the builder checks before it finishes a file.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('better-sqlite3');
const { RoaringBitmap32 } = require('roaring');
const { TerminologyBuilder, finishFile, vacuumFile } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const { computeIntegrity, schemaText, catalogText } = require('../../tx/sqlite-v2/integrity');
const { readFileMeta } = require('../../tx/sqlite-v2/meta');
const { countsFromLE, countsToLE, textIndexOf, WordIndex } = require('../../tx/sqlite-v2/text-index');
const { stemmerName } = require('../../tx/library/text-match');
const { importSnomedV2 } = require('../../tx/importers/import-sct-v2.module');

const SRC = path.resolve(__dirname, '../../tx/data/snomed');
let dir;
beforeAll(() => { dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-integrity-')); });
afterAll(() => { fs.rmSync(dir, { recursive: true, force: true }); });

/** a small file: a hierarchy, an inactive concept, items, text and integer-looking identifiers */
function build(dest, { vacuum = true } = {}) {
  const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri: 'http://example.org/cs', version: '1' });
  const isa = b.property({ code: 'isa', shape: 'link', subsumption: true });
  const part = b.property({ code: 'part', shape: 'link' });
  const alt = b.property({ code: 'alt', shape: 'identifier' });
  const c = {};
  for (const code of ['root', 'A', 'B', 'C', 'X']) c[code] = b.concept(code, { active: code !== 'X', display: `display ${code}` });
  b.link(c.A, isa, c.root); b.link(c.B, isa, c.A); b.link(c.C, isa, c.root); b.link(c.X, isa, c.root);
  b.link(c.B, part, c.C);
  b.identifier(alt, '123', c.A, { resolves: 1 });
  b.identifier(alt, 'K9', c.B, { resolves: 1 });
  b.identifier(alt, 77, c.C);
  for (const code of ['A', 'B', 'C']) b.item(c[code], { language: 'en', text: `term ${code}` });
  const summary = b.finish({}, { vacuum });
  return summary;
}

/** a copy of `file` changed by fn(db) */
function changed(file, name, fn, { refinish = false } = {}) {
  const f = path.join(dir, name);
  fs.copyFileSync(file, f);
  const db = new Database(f);
  try {
    fn(db);
    if (refinish) finishFile(db, f);
  } finally { db.close(); }
  return f;
}

/** make a copy a file written before `requires` existed */
const preRequires = (db) => db.exec("DELETE FROM meta WHERE key IN ('requires', 'integrity', 'ix.ix_word.stemmers', 'ix.ix_word.scope')");

let file;
beforeAll(() => {
  file = path.join(dir, 'small.db');
  build(file);
});

describe('meta: the closed key list and requires', () => {
  test('a built file requires identifier-text and states its integrity facts, which a reader recomputes', () => {
    const db = new Database(file, { readonly: true });
    try {
      const m = new Map(db.prepare('SELECT key, value FROM meta').raw().all());
      expect(JSON.parse(m.get('requires'))).toEqual(['identifier-text']);
      expect(JSON.parse(m.get('integrity'))).toEqual(computeIntegrity(db));
      expect(JSON.parse(m.get('integrity')).items).toBe(3);
      // the digest texts as the format states them: rows joined by LF, no trailing LF
      expect(schemaText(db)).toMatch(/^index\tconcept_code\tconcept\tCREATE UNIQUE INDEX/m);
      expect(schemaText(db).endsWith('\n')).toBe(false);
      const cat = catalogText(db).split('\n');
      expect(cat[0]).toBe("code_system\t1,'http://example.org/cs','1',NULL,NULL,NULL,'complete',NULL,NULL,1,5,4,NULL");
      expect(cat.filter((l) => l.startsWith('meta\t')).map((l) => l.split(',')[0])).toEqual(["meta\t'format'", "meta\t'languages'", "meta\t'requires'"]);
      expect(cat.some((l) => /provenance\.|'integrity'/.test(l))).toBe(false);
      expect(m.has('behaviour.expansionOrder')).toBe(false);
    } finally { db.close(); }
    const S = openStore(file, { unregistered: true });
    try { expect([S.preRequires, S.requires, S.identifierText]).toEqual([false, ['identifier-text'], true]); } finally { S.close(); }
  });

  test('a required feature the reader does not know is refused, naming it', () => {
    const f = changed(file, 'req.db', (db) => db.exec(`UPDATE meta SET value = '["identifier-text","colour-codes"]' WHERE key = 'requires'`), { refinish: false });
    expect(() => openStore(f)).toThrow(/requires the feature colour-codes, which this server does not know/);
    expect(() => readFileMeta([['format', 'tx-terminology/1'], ['requires', '["a","a"]']], 'x')).toThrow(/meta requires has a malformed value/);
  });

  test('an unknown key is refused; provenance.* is open; a malformed value is refused, not ignored', () => {
    expect(() => openStore(changed(file, 'key.db', (db) => db.exec("INSERT INTO meta VALUES ('colour', 'red')")))).toThrow(/unknown meta key colour/);
    expect(() => openStore(changed(file, 'case.db', (db) => db.exec("INSERT INTO meta VALUES ('Provenance.x', 'y')")))).toThrow(/unknown meta key Provenance\.x/);
    const prov = changed(file, 'prov.db', (db) => db.exec("INSERT INTO meta VALUES ('provenance.anything', 'at all')"));
    openStore(prov, { unregistered: true }).close();
    expect(() => openStore(changed(file, 'lang.db', (db) => db.exec("UPDATE meta SET value = 'en' WHERE key = 'languages'")))).toThrow(/meta languages is not JSON/);
    expect(() => openStore(changed(file, 'integ.db', (db) => db.exec(`UPDATE meta SET value = '{"items": 3}' WHERE key = 'integrity'`))))
      .toThrow(/meta integrity has a malformed value/);
    expect(() => openStore(changed(file, 'none.db', (db) => db.exec("DELETE FROM meta WHERE key = 'integrity'")))).toThrow(/carries meta integrity; it has none/);
  });

  test('a retired key is refused in a file with requires, accepted and ignored in a file without', () => {
    expect(() => openStore(changed(file, 'retired.db', (db) => db.exec(`INSERT INTO meta VALUES ('behaviour.expansionOrder', '"stored"')`), { refinish: true })))
      .toThrow(/unknown meta key behaviour.expansionOrder \(a retired key/);
    expect(() => openStore(changed(file, 'retired2.db', (db) => db.exec("INSERT INTO meta VALUES ('ix.ix_key.normalForm.stats', '{}')"))))
      .toThrow(/unknown meta key ix.ix_key.normalForm.stats/);
    const old = changed(file, 'old.db', (db) => {
      preRequires(db);
      db.exec(`INSERT INTO meta VALUES ('behaviour.expansionOrder', '"stored"'), ('behaviour.lookupName', '"title"'), ('linkOrder', 'seq'),
        ('searchTieBreak', 'rank'), ('ix.ix_key.normalForm.stats', '{}')`);
      db.exec("UPDATE code_system SET name = 'not checked: no integrity facts'");
    });
    const S = openStore(old, { unregistered: true });
    try {
      expect(S.preRequires).toBe(true);
      expect(S.expansionOrder).toBe('ids'); // the retired value is ignored: the rule for the system
      expect(S.idOf('B')).toBeGreaterThan(0);
    } finally { S.close(); }
    // the builder refuses to write one
    const b = new TerminologyBuilder(path.join(dir, 'never.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    b.concept('a');
    b.setMeta('linkOrder', 'seq');
    expect(() => b.finish()).toThrow(/unknown meta key linkOrder/);
  });

  test('grammar: icd11 is a grammar this reader does not implement: refused; an unknown grammar is malformed', () => {
    expect(() => openStore(changed(file, 'icd.db', (db) => db.exec(`INSERT INTO meta VALUES ('behaviour.grammar', '"icd11"')`), { refinish: true })))
      .toThrow(/grammar icd11 \(behaviour.grammar\), which this server does not implement/);
    expect(() => openStore(changed(file, 'icd-old.db', (db) => { preRequires(db); db.exec(`INSERT INTO meta VALUES ('behaviour.grammar', '"icd11"')`); })))
      .toThrow(/does not implement/);
    expect(() => openStore(changed(file, 'gram.db', (db) => db.exec(`INSERT INTO meta VALUES ('behaviour.grammar', '"loinc"')`))))
      .toThrow(/meta behaviour.grammar has a malformed value/);
  });
});

describe('behaviour: grammar and filters', () => {
  const MODIFIED = [{ code: 'modified', operator: ['='], values: ['true', 'false'] }, { code: 'inactive', operator: ['='] }];

  test('grammar cpt: a grammar this reader does not implement: the file is written and checked, then refused to serve', () => {
    const f = path.join(dir, 'cpt.db');
    const b = new TerminologyBuilder(f, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/modifiers', version: '1' });
    b.concept('a');
    b.setBehaviour('grammar', 'cpt');
    b.setBehaviour('filters', MODIFIED);
    b.finish();
    const db = new Database(f, { readonly: true });
    try {
      const m = readFileMeta(db.prepare('SELECT key, value FROM meta').raw().all(), f);
      expect([m.preRequires, m.grammar, m.filters]).toEqual([false, 'cpt', MODIFIED]);
    } finally { db.close(); }
    expect(() => openStore(f)).toThrow(/grammar cpt \(behaviour.grammar\), which this server does not implement/);
  });

  test('filters: accepted in a file with requires (a grammar-defined code) and in one without; this reader refuses to serve a restricted list', () => {
    const f = changed(file, 'filters.db', (db) => db.prepare("INSERT INTO meta VALUES ('behaviour.filters', ?)").run(JSON.stringify(MODIFIED)), { refinish: true });
    const db = new Database(f, { readonly: true });
    try {
      expect(readFileMeta(db.prepare('SELECT key, value FROM meta').raw().all(), f).filters).toEqual(MODIFIED);
    } finally { db.close(); }
    expect(() => openStore(f)).toThrow(/restricts the filters the system understands \(behaviour.filters\), which this server does not apply/);
    const old = changed(file, 'filters-old.db', (db) => { preRequires(db); db.prepare("INSERT INTO meta VALUES ('behaviour.filters', ?)").run(JSON.stringify(MODIFIED)); });
    expect(() => openStore(old)).toThrow(/behaviour.filters\), which this server does not apply/);
    // null: no restriction
    const none = changed(file, 'filters-null.db', (db) => db.exec("INSERT INTO meta VALUES ('behaviour.filters', 'null')"), { refinish: true });
    openStore(none, { unregistered: true }).close();
  });

  test('a malformed filters value is refused, in a file with requires or without', () => {
    const meta = (v, pre = false) => [['format', 'tx-terminology/1'], ...(pre ? [] : [['requires', '["identifier-text"]'], ['integrity', JSON.stringify({ items: 0, schema: 'a'.repeat(64), catalog: 'b'.repeat(64) })]]), ['behaviour.filters', v]];
    for (const pre of [false, true]) {
      for (const bad of ['[{"code": "kind", "operator": ["like"]}]', '[{"code": "kind", "operator": []}]', '[{"code": "kind", "operator": ["="], "values": "product"}]',
        '[{"code": "kind", "operator": ["="], "other": 1}]', '{"code": "kind"}', 'modified']) {
        expect(() => readFileMeta(meta(bad, pre), 'x')).toThrow(/meta behaviour.filters (has a malformed value|is not JSON)/);
      }
      expect(readFileMeta(meta('[{"code": "kind", "operator": ["=", "in"], "values": ["product"]}]', pre), 'x').filters).toEqual([{ code: 'kind', operator: ['=', 'in'], values: ['product'] }]);
    }
  });
});

describe('integrity facts: each check at open trips on a changed copy', () => {
  const trips = (name, fn, msg) => expect(() => openStore(changed(file, name, fn))).toThrow(msg);

  test('1. file length', () => {
    const f = path.join(dir, 'long.db');
    fs.copyFileSync(file, f);
    fs.appendFileSync(f, Buffer.alloc(100));
    expect(() => openStore(f)).toThrow(/integrity check failed: file length/);
    const t = path.join(dir, 'short.db');
    fs.writeFileSync(t, fs.readFileSync(file).subarray(0, fs.statSync(file).size - 4096));
    expect(() => openStore(t)).toThrow(/integrity check failed: file length|malformed|not a database/);
  });

  test('2. schema digest', () => trips('schema.db', (db) => db.exec('CREATE INDEX extra ON concept(display)'), /integrity check failed: schema digest/));

  test('3. catalog digest: code_system, catalog, meta', () => {
    trips('cs.db', (db) => db.exec("UPDATE code_system SET title = 'another title'"), /integrity check failed: catalog digest/);
    trips('prop.db', (db) => db.exec("UPDATE property SET filterable = 0 WHERE code = 'part'"), /integrity check failed: catalog digest/);
    trips('meta.db', (db) => db.exec(`UPDATE meta SET value = '["en","fr"]' WHERE key = 'languages'`), /integrity check failed: catalog digest/);
    // provenance is not in it
    const ok = changed(file, 'prov2.db', (db) => db.exec("UPDATE meta SET value = 'someone else' WHERE key = 'provenance.importer'"));
    openStore(ok, { unregistered: true }).close();
  });

  test('4. concept ids and the active prefix', () => {
    trips('lastc.db', (db) => db.exec('DELETE FROM concept WHERE id = (SELECT max(id) FROM concept)'), /integrity check failed: concept ids/);
    trips('act.db', (db) => db.exec('UPDATE concept SET active = 0 WHERE id = (SELECT active_count FROM code_system)'), /integrity check failed: active concepts/);
    trips('inact.db', (db) => db.exec('UPDATE concept SET active = 1 WHERE id = (SELECT active_count + 1 FROM code_system)'), /integrity check failed: active concepts/);
  });

  test('5. item ids', () => {
    trips('item.db', (db) => db.exec('DELETE FROM item WHERE id = (SELECT max(id) FROM item)'), /integrity check failed: item ids/);
  });

  test('6. the all and active sets', () => {
    trips('all.db', (db) => db.exec('UPDATE ix_set SET card = card + 1 WHERE kind = 1'), /integrity check failed: ix_set all/);
    trips('active.db', (db) => db.exec('DELETE FROM ix_set WHERE kind = 2'), /integrity check failed: ix_set active/);
  });

  test('the index builder skips the checks of a finished file mid-build; the default does not', () => {
    const f = changed(file, 'mid.db', (db) => db.exec("DELETE FROM meta WHERE key = 'integrity'"));
    const db = new Database(f, { readonly: true });
    try {
      const { Store } = require('../../tx/sqlite-v2/store');
      expect(() => new Store(f, { db, unregistered: true })).toThrow(/carries meta integrity/);
      expect(new Store(f, { db, unregistered: true, unfinished: true }).idOf('A')).toBeGreaterThan(0);
    } finally { db.close(); }
  });
});

describe('identifier values', () => {
  test('a file with requires: every value TEXT, probes bind text', () => {
    const db = new Database(file, { readonly: true });
    try {
      expect(db.prepare('SELECT DISTINCT typeof(value) FROM identifier').pluck().all()).toEqual(['text']);
      expect(db.prepare('SELECT DISTINCT typeof(value) FROM ix_by_subject').pluck().all()).toEqual(['text']);
      // item.external_id is unchanged (none here)
    } finally { db.close(); }
    const S = openStore(file, { unregistered: true });
    try {
      expect(S.identifierAsCode('123').code).toBe('A');
      expect(S.identifierAsCode('K9').code).toBe('B');
      expect(S.identifierAsCode(123).code).toBe('A');
      const alt = S.catalog.get('alt');
      expect(S.subjectsOfIdentifiers(alt, ['77', 'K9'])).toEqual([S.idOf('C'), S.idOf('B')].sort((a, b) => a - b));
    } finally { S.close(); }
  });

  test('a file without requires: INTEGER and TEXT values, probes typed as before', () => {
    const f = changed(file, 'mixed.db', (db) => {
      preRequires(db);
      db.exec("UPDATE identifier SET value = CAST(value AS INTEGER) WHERE value GLOB '[0-9]*'");
      db.exec("UPDATE ix_by_subject SET value = CAST(value AS INTEGER) WHERE value GLOB '[0-9]*'");
    });
    const db = new Database(f, { readonly: true });
    try { expect(db.prepare('SELECT typeof(value) FROM identifier ORDER BY 1').pluck().all()).toEqual(['integer', 'integer', 'text']); } finally { db.close(); }
    const S = openStore(f, { unregistered: true });
    try {
      expect(S.identifierText).toBe(false);
      expect(S.identifierAsCode('123').code).toBe('A');
      expect(S.identifierAsCode('K9').code).toBe('B');
      expect(S.subjectsOfIdentifiers(S.catalog.get('alt'), ['77', 'K9'])).toEqual([S.idOf('C'), S.idOf('B')].sort((a, b) => a - b));
    } finally { S.close(); }
  });
});

describe('the word index facts', () => {
  let sct;
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  beforeAll(async () => {
    // the RF2 subset's modules merged into one snapshot (as tests/tx/sqlite-v2-format-cases.test.js)
    const snap = path.join(dir, 'Snapshot');
    const groups = new Map();
    for (const f of walk(SRC)) {
      if (!f.endsWith('.txt') || /Readme|license/i.test(f)) continue;
      const rel = path.relative(SRC, f);
      const key = path.join(path.dirname(rel), path.basename(rel).replace(/_(INT|TEST1000003|LO1010000)_/, '_MERGED_'));
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(f);
    }
    for (const [k, files] of groups) {
      const out = path.join(snap, k);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, files.flatMap((f, i) => fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean).slice(i ? 1 : 0)).join('\n') + '\n');
    }
    sct = path.join(dir, 'sct.db');
    await importSnomedV2({ source: snap, dest: sct, edition: '31000003106', version: '20250909', overwrite: true, normalForms: false, log: () => {} });
  }, 120000);

  test('scope and stemmers recorded; the stored index used when they are this reader\'s', () => {
    const S = openStore(sct, { unregistered: true });
    try {
      expect(S.meta.get('ix.ix_word.scope')).toBe('snomed');
      const st = JSON.parse(S.meta.get('ix.ix_word.stemmers'));
      expect(Object.keys(st).length).toBeGreaterThan(0);
      for (const [lang, name] of Object.entries(st)) expect(name).toBe(stemmerName(lang));
      expect(st.en).toBe('natural:PorterStemmer');
      expect(S.wordIndexState('snomed').used).toBe(true);
      expect(textIndexOf(S, 'snomed')).toBeInstanceOf(WordIndex);
      // the scope is the dialect's: another dialect's search does not use it
      expect(S.wordIndexState('loinc')).toMatchObject({ used: false, reason: expect.stringMatching(/scope snomed/) });
    } finally { S.close(); }
    expect(stemmerName('nb-NO')).toBe('natural:PorterStemmerNo');
    expect(stemmerName('ja')).toBe('none');
  });

  test('the counts row: 2 * (N + 1) bytes, little-endian on every host', () => {
    const db = new Database(sct, { readonly: true });
    try {
      const n = db.prepare('SELECT concept_count FROM code_system WHERE served = 1').pluck().get();
      const b = db.prepare("SELECT ids FROM ix_word WHERE lang = 'en' AND word = ''").pluck().get();
      expect(b.length).toBe(2 * (n + 1));
      const counts = countsFromLE(b);
      for (let i = 0; i < counts.length; i++) expect(counts[i]).toBe(b[2 * i] | (b[2 * i + 1] << 8));
      expect(Buffer.compare(countsToLE(counts), b)).toBe(0);
      expect(counts.some((c) => c > 0)).toBe(true);
    } finally { db.close(); }
    expect(Array.from(countsFromLE(Buffer.from([1, 0, 0, 1, 0xff, 0xff])))).toEqual([1, 256, 65535]);
    expect([...countsToLE(Uint16Array.from([1, 256]))]).toEqual([1, 0, 0, 1]);
  });

  test('another stemmer or scope: the stored index is not used, the search builds one in memory and answers the same', () => {
    const search = (f) => {
      const S = openStore(f, { unregistered: true });
      try { return { state: S.wordIndexState('snomed'), index: textIndexOf(S, 'snomed').constructor.name, hits: S.searchText('fracture', null, 'designation', 'en').toArray() }; } finally { S.close(); }
    };
    const base = search(sct);
    expect(base.index).toBe('WordIndex');
    expect(base.hits.length).toBeGreaterThan(0);
    const stem = search(changed(sct, 'sct-stem.db', (db) => db.exec(`UPDATE meta SET value = json_set(value, '$.en', 'snowball:english') WHERE key = 'ix.ix_word.stemmers'`), { refinish: true }));
    expect(stem.state).toMatchObject({ used: false, reason: expect.stringMatching(/language en: stemmer snowball:english/) });
    expect(stem.index).toBe('MemoryTextIndex');
    expect(stem.hits).toEqual(base.hits);
    const scope = search(changed(sct, 'sct-scope.db', (db) => db.exec("UPDATE meta SET value = 'loinc' WHERE key = 'ix.ix_word.scope'"), { refinish: true }));
    expect(scope.state).toMatchObject({ used: false, reason: expect.stringMatching(/scope loinc/) });
    expect(scope.index).toBe('MemoryTextIndex');
    expect(scope.hits).toEqual(base.hits);
    // a file without requires uses its stored index as before
    const old = search(changed(sct, 'sct-old.db', preRequires));
    expect(old.index).toBe('WordIndex');
  });
});

describe('the builder checks the contracts before it finishes a file', () => {
  /** an unfinished build (finish without vacuum), changed, then finished: the error vacuumFile throws */
  const broken = (name, fn) => {
    const f = path.join(dir, name);
    build(f, { vacuum: false });
    const db = new Database(f);
    try { fn(db); } finally { db.close(); }
    let err = null;
    try { vacuumFile(f); } catch (e) { err = e; }
    return err;
  };

  test('an unchanged build finishes', () => {
    expect(broken('fine.db', () => {})).toBeNull();
    openStore(path.join(dir, 'fine.db'), { unregistered: true }).close();
  });

  test('a kind 4 set that contains its anchor', () => {
    const e = broken('anchor.db', (db) => {
      const r = db.prepare('SELECT value, data FROM ix_set WHERE kind = 4 LIMIT 1').get();
      const bm = RoaringBitmap32.deserialize(r.data, 'portable');
      bm.add(r.value);
      db.prepare('UPDATE ix_set SET data = ?, card = ? WHERE kind = 4 AND value = ?').run(Buffer.from(bm.serialize('portable')), bm.size, r.value);
    });
    expect(e && e.message).toMatch(/contract: the descendants of concept \d+ \(ix_set kind 4\) include the concept itself/);
  });

  test('ix_in without every link of a by_target property', () => {
    const e = broken('ixin.db', (db) => db.exec('DELETE FROM ix_in WHERE (target_id, subject_id) = (SELECT target_id, subject_id FROM ix_in LIMIT 1)'));
    expect(e && e.message).toMatch(/contract: ix_in does not hold exactly the \d+ links of the by_target properties/);
  });

  test('a second subsumption property', () => {
    const e = broken('sub.db', (db) => db.exec("UPDATE property SET subsumption = 1 WHERE code = 'part'"));
    expect(e && e.message).toMatch(/contract: more than one property with subsumption = 1/);
  });

  test('an INTEGER identifier value; a set with an id outside 1..N; a short ix_order block; a missing index', () => {
    expect(broken('int.db', (db) => db.exec("UPDATE identifier SET value = 123 WHERE value = '123'")).message).toMatch(/contract: an identifier value is not TEXT/);
    expect(broken('range.db', (db) => {
      const bm = new RoaringBitmap32([1, 2, 99]);
      db.prepare('UPDATE ix_set SET data = ?, card = 3 WHERE kind = 4 AND value = (SELECT value FROM ix_set WHERE kind = 4 LIMIT 1)').run(Buffer.from(bm.serialize('portable')));
    }).message).toMatch(/contract: ix_set kind 4 value \d+ holds an id outside 1\.\.5/);
    expect(broken('order.db', (db) => db.exec("INSERT INTO ix_order VALUES ('rank', 0, x'00000000')")).message).toMatch(/contract: ix_order rank has 1 entries, not 6/);
    expect(broken('index.db', (db) => db.exec('DROP INDEX item_definition')).message).toMatch(/contract: the index item_definition is missing/);
  });
});
