'use strict';

// The terminology file format, revision fhir-reading (tx/sqlite-v2/README.md), on small generic
// fixtures: identification and the meta rule; identifier text; the word index from meta search;
// concept status and the compatibility switch; how properties are reported; item uses; filter rows;
// designations; text search, versions, implicit value sets and maps, expansion limits; grammars;
// the builder's contracts and integrity facts.

const fs = require('fs');
const os = require('os');
const path = require('path');
const Database = require('../../library/sql/better-sqlite3');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { openStore } = require('../../tx/sqlite-v2/store');
const { readMeta } = require('../../tx/sqlite-v2/meta');
const { Compiler } = require('../../tx/sqlite-v2/engine/compile');
const { Engine } = require('../../tx/sqlite-v2/engine/engine');

let dir;
let op;
beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-format-'));
  const { OperationContext } = require('../../tx/operation-context');
  const { TestUtilities } = require('../test-utilities');
  op = new OperationContext('en', await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions()));
});
afterAll(() => { fs.rmSync(dir, { recursive: true, force: true }); });

const ALL_OPS = ['=', 'is-a', 'descendent-of', 'is-not-a', 'in', 'not-in', 'generalizes', 'child-of', 'descendent-leaf'];
const PROP_OPS = ['=', 'in', 'not-in', 'exists', 'regex'];

let seq = 0;
/**
 * a small file: a hierarchy, a literal, designations; build(b, c) adds to it; reading: the file's
 * FHIR reading (TerminologyBuilder.reading), by default the concept and colour filters
 */
function fixture(build = null, { uri = 'http://example.org/cs', reading = undefined } = {}) {
  const dest = path.join(dir, `f${++seq}.db`);
  const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
  b.codeSystem({ uri, version: '1', name: 'Example', title: 'The Example System', caseSensitive: true, hierarchyMeaning: 'is-a', defaultLanguage: 'en' });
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
  b.reading(reading !== undefined ? reading : {
    filters: [{ code: 'concept', operators: ALL_OPS, reads: 'concept' }, { code: 'colour', operators: PROP_OPS, reads: 'colour' }],
  });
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
    else w.prepare('INSERT OR REPLACE INTO meta VALUES (?, ?)').run(k, typeof v === 'string' ? v : JSON.stringify(v));
  }
  w.close();
  return f;
}

/** a copy of a file changed by sql */
function withSql(file, sql) {
  const f = path.join(dir, `s${++seq}.db`);
  fs.copyFileSync(file, f);
  const w = new Database(f);
  w.exec(sql);
  w.close();
  return f;
}

function withStore(file, fn) {
  const S = openStore(file, { unregistered: true });
  try { return fn(S); } finally { S.close(); }
}

const factories = [];
afterAll(() => { for (const f of factories) f.store.close(); });
/** a provider over a file (the generic factory, or the grammar's) */
async function provider(file) {
  const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
  const f = await loadSqliteV2Factory(op.i18n, file);
  factories.push(f);
  return { f, p: await f.build(op, []) };
}

/** $lookup properties as "name=value" */
async function lookup(p, code, props = []) {
  const params = [];
  await p.extendLookup((await p.locate(code)).context, props, params);
  return params.filter((x) => x.name === 'property').map((x) => {
    const v = x.part.find((y) => y.name === 'value');
    const k = Object.keys(v).find((y) => y.startsWith('value'));
    return x.part.find((y) => y.name === 'code').valueCode + '=' + (typeof v[k] === 'object' ? v[k].code : v[k]);
  });
}

/** the codes a filter selects, sorted */
function select(S, prop, opName, value, grammar = {}) {
  const n = new Compiler({ store: S, grammar }).filter(prop, opName, value);
  return new Engine(S).evaluate(n).toArray().map((id) => S.conceptRows([id]).get(id).code).sort();
}

async function designations(p, code) {
  const { Designations } = require('../../tx/library/designations');
  const ds = new Designations(op.i18n.languageDefinitions);
  await p.designations((await p.locate(code)).context, ds);
  return ds.designations.map((d) => [d.value, d.language ? d.language.code : null, d.use ? d.use.code : null, d.status || 'active']);
}

describe('identification and the meta rule', () => {
  let base;
  beforeAll(() => { base = fixture(); });

  test('the builder writes requires identifier-text and fhir-reading', () => {
    withStore(base, (S) => expect(S.requires).toEqual(['identifier-text', 'fhir-reading']));
  });

  test('a file written before the revision is refused with a message to re-import it', () => {
    for (const r of ['["identifier-text"]', '[]', null]) {
      expect(() => openStore(withMeta(base, { requires: r }))).toThrow(/a terminology file written before the fhir-reading revision; re-import it/);
    }
  });

  test('a required feature this reader does not know refuses the file, naming it; requires is a list of distinct strings', () => {
    expect(() => openStore(withMeta(base, { requires: '["identifier-text", "fhir-reading", "time-travel"]' }))).toThrow(/requires the feature time-travel, which this server does not know/);
    expect(() => openStore(withMeta(base, { requires: '"fhir-reading"' }))).toThrow(/meta requires = "fhir-reading" is not a value/);
  });

  test('a key or column of the earlier revision is refused (a writer\'s mistake)', () => {
    for (const k of ['behaviour.grammar', 'behaviour.anything', 'linkOrder', 'searchTieBreak', 'propertyUris', 'ix.ix_word.names']) {
      expect(() => openStore(withMeta(base, { [k]: '"x"' }))).toThrow(new RegExp(`meta ${k.replace('.', '\\.')} is a key of an earlier revision`));
    }
    expect(() => openStore(withSql(base, 'ALTER TABLE property ADD COLUMN filterable INTEGER'))).toThrow(/property has the columns filterable of an earlier revision/);
    expect(() => openStore(withSql(base, 'ALTER TABLE item_use ADD COLUMN reported_as TEXT'))).toThrow(/item_use has the column reported_as of an earlier revision/);
  });

  test('a catalog that breaks a contract the reader relies on is refused at open', () => {
    // two hierarchies; two ordered link properties
    expect(() => openStore(withSql(base, "UPDATE property SET subsumption = 1 WHERE code = 'colour'"))).toThrow(/more than one property with subsumption = 1/);
    expect(() => openStore(withSql(base, "UPDATE property SET ordered = 1, shape = 'link' WHERE code IN ('parent', 'colour')"))).toThrow(/more than one ordered link property/);
    // two rows reported under one name; also asked as another row's name
    expect(() => openStore(withSql(base, "UPDATE property SET fhir_code = 'parent' WHERE code = 'colour'"))).toThrow(/properties parent and colour are both reported as parent/);
    expect(() => openStore(withSql(base, `UPDATE property SET also_asked_as = '["parent"]' WHERE code = 'colour'`))).toThrow(/property colour: also asked as parent, the name of parent/);
    // inverse_of names no row; a property_member row names no row; members that make a cycle
    expect(() => openStore(withSql(base, "UPDATE property SET inverse_of = 999 WHERE code = 'colour'"))).toThrow(/property colour: inverse_of 999, which is no property/);
    expect(() => openStore(withSql(base, "INSERT INTO property_member SELECT id, 999 FROM property WHERE code = 'colour'"))).toThrow(/property_member \(\d+, 999\) names no property/);
    expect(() => openStore(withSql(base, `UPDATE property SET shape = 'union' WHERE code IN ('parent', 'colour');
      INSERT INTO property_member SELECT a.id, b.id FROM property a, property b WHERE a.code = 'parent' AND b.code = 'colour';
      INSERT INTO property_member SELECT a.id, b.id FROM property a, property b WHERE a.code = 'colour' AND b.code = 'parent';`))).toThrow(/property_member rows make a cycle/);
  });

  test('a word index made by rules this server does not implement is refused', () => {
    expect(() => openStore(withMeta(base, { 'ix.ix_word.format': 'text-match/2' }))).toThrow(/meta ix\.ix_word\.format = text-match\/2 is not a value this server knows/);
  });

  test('an unknown meta key is ignored; a known key with a malformed value is refused, naming key and value', () => {
    const f = withMeta(base, { 'colour.of.the.day': 'blue', 'ix.ix_word.someday': '{' });
    withStore(f, (S) => expect(S.system).toBe('http://example.org/cs'));
    const m = readMeta(new Database(f, { readonly: true }).prepare('SELECT key, value FROM meta').raw().all(), f);
    expect(m.ignored.sort()).toEqual(['colour.of.the.day', 'ix.ix_word.someday']);
    expect(() => openStore(withMeta(base, { order: '{"expansion": ["sideways"]}' }))).toThrow(/meta order = .* is not a value this server knows/);
    expect(() => openStore(withMeta(base, { conceptStatus: '[{"property": "colour", "values": {"red": ["retired"]}}]' }))).toThrow(/meta conceptStatus = .* is not a value/);
    expect(() => openStore(withMeta(base, { version: 'prefix' }))).toThrow(/meta version = prefix is not JSON/);
    expect(() => openStore(withMeta(base, { languages: '"en"' }))).toThrow(/meta languages = "en" is not a value/);
    expect(() => openStore(withMeta(base, { 'ix.ix_order.walk.reached': '-1' }))).toThrow(/meta ix.ix_order.walk.reached = -1 is not a value/);
    expect(() => openStore(withMeta(base, { codeLink: '"https://example.org/c/"' }))).toThrow(/meta codeLink = .* is not a value/);
  });

  test('hierarchyMeaning: code_system.hierarchy_meaning, null when the file does not say', async () => {
    expect((await provider(base)).p.hierarchyMeaning()).toBe('is-a');
    expect((await provider(withSql(base, 'UPDATE code_system SET hierarchy_meaning = NULL'))).p.hierarchyMeaning()).toBeNull();
    expect((await provider(withSql(base, "UPDATE code_system SET hierarchy_meaning = 'part-of'"))).p.hierarchyMeaning()).toBe('part-of');
  });

  test('codeLink: the link a page gives a code, the template with the code URI-encoded; none without it', async () => {
    const link = async (file) => { const { f, p } = await provider(file); return f.codeLink((await p.locate('A')).context); };
    expect(await link(base)).toBeUndefined();
    expect(await link(withMeta(base, { codeLink: '"https://example.org/c/{code}?x={code}"' }))).toBe('https://example.org/c/A?x=A');
  });

  test('the members and keys of the final revision are known: translationDisplayIsSourceDisplay, implicitMaps.forwardOnly; a removed member is refused', () => {
    const f = withMeta(base, { compatibility: '{"translationDisplayIsSourceDisplay": true}',
      implicitMaps: '{"base": "http://x/", "maps": [], "forwardOnly": true}' });
    withStore(f, (S) => {
      expect(S.compat.translationDisplayIsSourceDisplay).toBe(true);
      expect(S.implicitMapsSpec.forwardOnly).toBe(true);
    });
    withStore(base, (S) => expect([S.compat.translationDisplayIsSourceDisplay, !!S.implicitMapsSpec.forwardOnly]).toEqual([false, false]));
    expect(() => openStore(withMeta(base, { compatibility: '{"translationDisplayIsSourceDisplay": "yes"}' }))).toThrow(/meta compatibility = .* is not a value/);
    // members that asked for a classic provider's answers (LOINC, SNOMED CT, RxNorm and OMOP files
    // written before they were dropped): a file to re-import, not one with an unknown member
    for (const [m, v] of [['isAListsFocusFirst', true], ['displayDesignation', 'once'], ['expansionNeverNests', false], ['missingValueFiltersAs', {}]]) {
      expect(() => openStore(withMeta(base, { compatibility: JSON.stringify({ [m]: v }) })))
        .toThrow(new RegExp(`written by an earlier version of the importers \\(its meta compatibility has ${m}, which this server no longer reads\\); re-import it`));
    }
    expect(() => openStore(withMeta(base, { implicitMaps: '{"base": "http://x/", "maps": [], "forwardOnly": 1}' }))).toThrow(/meta implicitMaps = .* is not a value/);
    expect(() => openStore(withMeta(base, { implicitValueSets: '[{"url": "http://x/vs", "include": {}, "name": "All {code}"}]' }))).toThrow(/meta implicitValueSets = .* is not a value/);
  });

  test('an unknown compatibility member is refused; the members of the final revision are read', () => {
    expect(() => openStore(withMeta(base, { compatibility: '{"keepEverything": true}' }))).toThrow(/meta compatibility = .* is not a value/);
    withStore(withMeta(base, { compatibility: '{"expansionKeepsRepeatedDesignations": true}' }), (S) => expect(S.compat.expansionKeepsRepeatedDesignations).toBe(true));
    withStore(withMeta(base, { implicitMaps: '{"base": "http://x/", "maps": [], "used": "to-"}' }), (S) => expect(S.implicitMapsSpec.used).toBe('to-'));
    // the alias columns: on an identifier row only, and alias_literals an object of templates
    expect(() => openStore(withSql(base, "UPDATE property SET alias_literals = '{}' WHERE code = 'colour'"))).toThrow(/property colour has alias_literals, which only an identifier row may have/);
  });

  test('messages are named by id: a member with a message\'s text (an earlier file) is refused as one to re-import; an id the translations do not have, or a malformed reference, is refused', () => {
    for (const m of ['unknownCodeMessage', 'filterUnknownCodeMessage', 'filterRejectMessage', 'wholeSystemRefusalMessage']) {
      expect(() => openStore(withMeta(base, { compatibility: JSON.stringify({ [m]: 'Not a valid code: {code}' }) }))).toThrow(/written before the fhir-reading revision; re-import it/);
    }
    expect(() => openStore(withMeta(base, { compatibility: '{"unknownCodeMessageId": {"id": "NO_SUCH_MESSAGE_ID"}}' })))
      .toThrow(/compatibility unknownCodeMessageId names the message NO_SUCH_MESSAGE_ID, which this server's translations do not have/);
    // (a message this server had and dropped: an earlier LOINC file names it)
    expect(() => openStore(withMeta(base, { compatibility: '{"unknownCodeMessageId": {"id": "FILTER_CODE_NOT_VALID"}}' })))
      .toThrow(/names the message FILTER_CODE_NOT_VALID, which this server's translations do not have: .*re-import it/);
    // the FHIRsmith release that wrote the file (provenance.fhirsmith) is quoted, when the file says and it looks like a version
    const retired = JSON.stringify({ isAListsFocusFirst: true });
    expect(() => openStore(withMeta(base, { compatibility: retired, 'provenance.fhirsmith': '1.1.3' })))
      .toThrow(/its meta compatibility has isAListsFocusFirst, which this server no longer reads\); re-import it from the release with tx-import \(the file was written by FHIRsmith 1\.1\.3\)$/);
    expect(() => openStore(withMeta(base, { compatibility: '{"unknownCodeMessageId": {"id": "FILTER_CODE_NOT_VALID"}}', 'provenance.fhirsmith': '1.1.3' })))
      .toThrow(/re-import it from the release with tx-import \(the file was written by FHIRsmith 1\.1\.3\)$/);
    for (const v of [null, '<script>alert(1)</script>', 'x'.repeat(60)]) {
      expect(() => openStore(withMeta(base, { compatibility: retired, 'provenance.fhirsmith': v })))
        .toThrow(/re-import it from the release with tx-import$/);
    }
    // an id that is a name every object has is no message either
    for (const id of ['constructor', 'toString', 'hasOwnProperty']) {
      expect(() => openStore(withMeta(base, { compatibility: `{"unknownCodeMessageId": {"id": "${id}"}}` })))
        .toThrow(new RegExp(`names the message ${id}, which this server's translations do not have`));
    }
    // a long value: the member at fault is named, wherever it is
    const long = { unknownCodeMessageId: { id: 'UNII_CODE_NOT_FOUND', params: ['code'] }, lookupNameIsTitle: true, translationDisplayIsSourceDisplay: true,
      expansionKeepsRepeatedDesignations: true, lookupListsCopyright: false, typedDesignationsInLookup: false, designationUse: 'source' };
    expect(() => openStore(withMeta(base, { compatibility: JSON.stringify({ ...long, notAMember: true }) }))).toThrow(/\(member notAMember is not one this server knows\)/);
    expect(() => openStore(withMeta(base, { compatibility: JSON.stringify({ ...long, lookupNameIsTitle: 'yes' }) }))).toThrow(/\(member lookupNameIsTitle has a value this server does not know\)/);
    for (const bad of ['"UNII_CODE_NOT_FOUND"', '{"id": "UNII_CODE_NOT_FOUND", "params": ["display"]}', '{"id": "UNII_CODE_NOT_FOUND", "text": "x"}']) {
      expect(() => openStore(withMeta(base, { compatibility: `{"filterRejectMessageId": ${bad}}` }))).toThrow(/meta compatibility = .* is not a value/);
    }
    withStore(withMeta(base, { compatibility: '{"filterRejectMessageId": {"id": "FILTER_CODE_NOT_IN_VALUE_SET", "params": ["code"]}}' }),
      (S) => expect(S.compat.filterRejectMessageId).toEqual({ id: 'FILTER_CODE_NOT_IN_VALUE_SET', params: ['code'] }));
    // the builder checks the same when it finishes a file
    const b = new TerminologyBuilder(path.join(dir, 'msg.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    b.concept('a');
    b.reading({ meta: { compatibility: { unknownCodeMessageId: { id: 'NO_SUCH_MESSAGE_ID', params: ['code'] } } } });
    expect(() => b.finish()).toThrow(/names the message NO_SUCH_MESSAGE_ID/);
  });

  test('a message the file names is in the request\'s language where the translations have it', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    const f = withMeta(base, { compatibility: '{"unknownCodeMessageId": {"id": "Unknown_Code_in_Version", "params": ["code", "system", "version"]}}' });
    const { p } = await provider(f);
    p.opContext = new OperationContext('nl', op.i18n);
    expect((await p.locate('nope')).message).toBe("Onbekende code 'nope' in codesysteem 'http://example.org/cs' versie '1'");
  });

  test('the builder refuses to finish a file with a key it does not know; provenance.* is free-form', () => {
    const b = new TerminologyBuilder(path.join(dir, 'never.db'), { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/x', version: '1' });
    b.concept('a');
    b.setMeta('dispalyContexts', { relations: [], preferred: 'x' });
    expect(() => b.finish()).toThrow(/meta dispalyContexts is not a key this builder knows/);
    const b2 = new TerminologyBuilder(path.join(dir, 'prov.db'), { overwrite: true, importer: 'test' });
    b2.codeSystem({ uri: 'http://example.org/x', version: '1' });
    b2.concept('a');
    b2.setMeta('provenance.anything', 'goes');
    b2.finish();
    withStore(path.join(dir, 'prov.db'), (S) => expect(S.conceptCount).toBe(1));
  });

  test('the grammar registry: plain codes, snomed, cpt and icd11 served; any other grammar refused, whatever the system', async () => {
    const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
    const plain = await loadSqliteV2Factory(op.i18n, base);
    plain.store.close();
    const cpt = await loadSqliteV2Factory(op.i18n, withMeta(base, { grammar: '"cpt"' }));
    expect(cpt.constructor.grammar).toBe('cpt');
    cpt.store.close();
    // icd11 reads its record relations: a file without them is refused, naming what is missing
    await expect(loadSqliteV2Factory(op.i18n, withMeta(base, { grammar: '"icd11"' }))).rejects.toThrow(/the grammar icd11 reads the record relation postcoordinationAxis, which the file does not have/);
    for (const g of ['klingon']) {
      await expect(loadSqliteV2Factory(op.i18n, withMeta(base, { grammar: JSON.stringify(g) }))).rejects.toThrow(new RegExp(`its codes are in the grammar ${g} \\(meta grammar\\), which this server does not implement`));
    }
    expect(() => openStore(withMeta(base, { implicitValueSets: '[{"grammar": "fhir_vs"}]' }))).toThrow(/a grammar template, but the file has no grammar/);
  });
});

describe('identifier values are TEXT', () => {
  let file;
  beforeAll(() => {
    file = fixture((b, c) => {
      const ndc = b.property({ code: 'alias', shape: 'identifier' });
      b.identifier(ndc, '00123', c.A, { resolves: 2 });
      b.identifier(ndc, '123', c.B, { resolves: 2 });
      b.identifier(ndc, 456, c.C); // a number: stored as text too
    });
  });

  test('every stored value is text', () => {
    const db = new Database(file, { readonly: true });
    try {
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
});

describe('the word index: meta search.names, stemmers per language, little-endian counts', () => {
  const ti = require('../../tx/sqlite-v2/text-index');
  const { stemmerName } = require('../../tx/library/text-match');
  // A: display, en syn 'apple tree', de syn 'Apfelbaum', an inactive en syn, a definition without a
  // use, a related name, an item with no language; C: an item with no language
  const rich = (search) => fixture((b, c) => {
    b.item(c.A, { language: 'en', use: { system: 'u', code: 'syn' }, text: 'withered tree', active: false });
    b.item(c.A, { kind: 1, language: 'en', text: 'a definition without use' });
    b.item(c.A, { language: 'en', use: { system: 'u', code: 'RELATED' }, text: 'related wording' });
    b.item(c.C, { use: { system: 'u', code: 'syn' }, text: 'unlabelled cherry' });
  }, { reading: search === undefined ? {} : { meta: { search } } });
  const names = (file) => withStore(file, (S) => {
    const out = [];
    S.eachSearchName((id, lang, term) => out.push([S.conceptRows([id]).get(id).code, lang, term]));
    return out.sort((x, y) => String(x).localeCompare(String(y)));
  });

  test('display: every non-empty display under the stated language; no items', () => {
    const got = names(rich({ names: { display: 'en-GB' } }));
    expect(got).toEqual(['A', 'B', 'C', 'X', 'root'].map((c) => [c, 'en', `display ${c}`]).sort((x, y) => String(x).localeCompare(String(y))));
  });

  test('items: every item in its own language (none: the default language); active, designations, excludeUses, includeUses, language', () => {
    const got = names(rich({ names: { items: {} } }));
    expect(got.filter((r) => r[0] === 'A').map((r) => r[2]).sort()).toEqual(['Apfelbaum', 'a definition without use', 'apple tree', 'related wording', 'withered tree']);
    expect(got.find((r) => r[2] === 'Apfelbaum')[1]).toBe('de');
    expect(got.find((r) => r[2] === 'unlabelled cherry')[1]).toBe('en');
    expect(names(rich({ names: { items: { active: true } } })).map((r) => r[2])).not.toContain('withered tree');
    expect(names(rich({ names: { items: { designations: true } } })).map((r) => r[2])).not.toContain('a definition without use');
    const ex = names(rich({ names: { items: { excludeUses: ['RELATED', 'not-a-use'] } } })).map((r) => r[2]);
    expect(ex).not.toContain('related wording');
    expect(ex).toContain('apple tree');
    expect(names(rich({ names: { items: { includeUses: ['RELATED', null] } } })).map((r) => r[2]).sort()).toEqual(['a definition without use', 'related wording']);
    expect(new Set(names(rich({ names: { items: { language: 'fr' } } })).map((r) => r[1]))).toEqual(new Set(['fr']));
  });

  test('a file without meta search has no names, no word index, and refuses a text filter', async () => {
    const f = rich(undefined);
    expect(names(f)).toEqual([]);
    const db = new Database(f, { readonly: true });
    try {
      expect(db.prepare('SELECT count(*) FROM ix_word').pluck().get()).toBe(0);
      expect(db.prepare("SELECT count(*) FROM meta WHERE key LIKE 'ix.ix_word.%'").pluck().get()).toBe(0);
    } finally { db.close(); }
    const { p } = await provider(f);
    await expect(p.searchFilter(await p.getPrepContext(true), 'apple')).rejects.toMatchObject({ statusCode: 422, msgId: 'TEXT_SEARCH_NOT_SUPPORTED' });
  });

  test('the index builder writes the stemmer of each language, and the counts row (2 * (N + 1) bytes, little-endian) exactly with search.shortlist', () => {
    const f = rich({ names: { items: { active: true, designations: true } }, shortlist: 200 });
    const db = new Database(f, { readonly: true });
    try {
      const meta = (k) => db.prepare('SELECT value FROM meta WHERE key = ?').pluck().get(k);
      expect(JSON.parse(meta('ix.ix_word.stemmers'))).toEqual({ de: stemmerName('de'), en: stemmerName('en') });
      const n = db.prepare('SELECT concept_count FROM code_system WHERE served = 1').pluck().get();
      const row = db.prepare("SELECT ids FROM ix_word WHERE lang = 'en' AND word = ''").pluck().get();
      expect(row.length).toBe(2 * (n + 1));
      const B = db.prepare("SELECT id FROM concept WHERE code = 'B'").pluck().get();
      const A = db.prepare("SELECT id FROM concept WHERE code = 'A'").pluck().get();
      expect(row.readUInt16LE(2 * B)).toBe(2); // banana, tree
      expect(row.readUInt16LE(2 * A)).toBe(4); // apple, tree, related, wording
      expect([...ti.countsToLE(Uint16Array.from([258]))]).toEqual([2, 1]);
    } finally { db.close(); }
    const g = rich({ names: { items: {} } });
    const dg = new Database(g, { readonly: true });
    try { expect(dg.prepare("SELECT count(*) FROM ix_word WHERE word = ''").pluck().get()).toBe(0); } finally { dg.close(); }
  });

  test('a language whose stemmer is not this server\'s is searched without the stored index, the others with it', () => {
    const f = rich({ names: { items: { active: true, designations: true } }, shortlist: 200 });
    const g = withMeta(f, { 'ix.ix_word.stemmers': JSON.stringify({ de: 'snowball:german', en: stemmerName('en') }) });
    const w = new Database(g);
    const empty = Buffer.from(new (require('roaring-js').RoaringBitmap32)().serialize('portable'));
    w.prepare("UPDATE ix_word SET ids = ? WHERE lang = 'de' AND word <> ''").run(empty);
    w.prepare("UPDATE ix_word SET ids = ? WHERE lang = 'en' AND word = 'banana'").run(empty);
    w.close();
    withStore(g, (S) => {
      expect(ti.textIndexOf(S).memLangs).toEqual(new Set(['de']));
      const codes = (bm) => bm.toArray().map((id) => S.conceptRows([id]).get(id).code);
      expect(codes(S.searchText('apfelbaum', null, 'de'))).toEqual(['A']);
      expect(codes(S.searchText('apple', null, 'en'))).toEqual(['A']);
      expect(codes(S.searchText('banana', null, 'en'))).toEqual([]);
    });
    withStore(f, (S) => expect(ti.textIndexOf(S)).toBeInstanceOf(ti.WordIndex));
  });

  test('a malformed search is refused', () => {
    const f = rich({ names: { items: {} } });
    expect(() => openStore(withMeta(f, { search: '{"names": {"items": {"active": "yes"}}}' }))).toThrow(/meta search = .* is not a value/);
    expect(() => openStore(withMeta(f, { search: '{"names": {}, "algorithm": "snomed"}' }))).toThrow(/meta search = .* is not a value/);
  });
});

describe('text search: the procedure\'s parameters', () => {
  // codes 10, 100, 1001, 20; names: 10 'aspirin tablet', 100 'aspirin', 1001 'aspirin', 20 'tablet'
  const file = (search, order) => {
    const dest = path.join(dir, `t${++seq}.db`);
    const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/t', version: '1', defaultLanguage: 'en' });
    const tty = b.property({ code: 'TTY', shape: 'literal', fhirType: 'code' });
    const names = { 10: 'aspirin tablet', 100: 'aspirin', 1001: 'aspirin aspirin', 20: 'tablet' };
    for (const [code, text] of Object.entries(names)) {
      const c = b.concept(code, { display: text });
      b.item(c, { language: 'en', use: { system: 'u', code: 'n' }, text });
      b.literal(c, tty, code === '1001' ? 'SY' : 'X');
    }
    b.reading({ meta: { search, ...(order ? { order } : {}) } });
    b.finish();
    return dest;
  };
  const hits = (f, q) => withStore(f, (S) => {
    const r = require('../../tx/sqlite-v2/text-index').search(S, q, 'en');
    return Array.from(r.ids).map((id) => S.conceptRows([id]).get(id).code);
  });

  test('names, candidates (hasLiteral), ties by code', () => {
    const names = { items: { designations: true } };
    expect(hits(file({ names }, { searchTies: ['code'] }), 'aspirin')).toEqual(['100', '1001', '10']);
    // a candidate with a TTY other than SY only
    expect(hits(file({ names, candidates: { hasLiteral: { property: 'TTY', except: ['SY'] } } }, { searchTies: ['code'] }), 'aspirin')).toEqual(['100', '10']);
    // nameScore as-written: the repeated word makes 1001 no exact name
    expect(hits(file({ names, nameScore: 'as-written' }, { searchTies: ['code'] }), 'aspirin')).toEqual(['100', '10', '1001']);
  });

  test('codes: text-prefix merged with the names; number-prefix listed first by code number', () => {
    const names = { items: { designations: true } };
    expect(hits(file({ names }, { searchTies: ['code'] }), '10')).toEqual(['10', '100', '1001']);
    expect(hits(file({ names, codeMatch: 'number-prefix', codeHits: 'first' }, { searchTies: ['code-number'] }), '10')).toEqual(['10', '100', '1001']);
    expect(hits(file({ names, codeMatch: 'number-prefix', codeHits: 'first' }, { searchTies: ['code-number'] }), '010')).toEqual(['10', '100', '1001']);
    expect(hits(file({ names }, { searchTies: ['code'] }), '010')).toEqual([]);
  });
});

describe('concept status (meta conceptStatus) and compatibility.statusReadingsIgnored', () => {
  // a LOINC-like file: STATUS ACTIVE / DEPRECATED / DISCOURAGED / NotStated(no row); kind 'header'
  // not selectable; status 'gone' unlisted
  const build = (compat) => fixture((b, c) => {
    const status = b.property({ code: 'STATUS', shape: 'literal', fhirType: 'string', role: 'status' });
    const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'code' });
    b.literal(c.A, status, 'ACTIVE');
    b.literal(c.B, status, 'DEPRECATED');
    b.literal(c.C, status, 'DISCOURAGED');
    b.literal(c.X, status, 'gone');
    b.literal(c.root, kind, 'header');
  }, { reading: {
    meta: {
      conceptStatus: [
        { property: 'STATUS', values: { DISCOURAGED: ['inactive'], DEPRECATED: ['inactive', 'deprecated'], gone: ['inactive', 'unlisted'] } },
        { property: 'kind', values: { header: ['notSelectable'] } },
      ],
      ...(compat ? { compatibility: { statusReadingsIgnored: [{ property: 'STATUS', values: { DEPRECATED: ['inactive'] } }] } } : {}),
    },
    filters: [{ code: 'concept', operators: ALL_OPS, reads: 'concept' }],
  } });
  const answers = async (file) => {
    const { p } = await provider(file);
    const out = {};
    for (const code of ['A', 'B', 'C', 'X', 'root']) {
      const ctx = (await p.locate(code)).context;
      out[code] = [await p.isInactive(ctx), await p.isDeprecated(ctx), await p.getStatus(ctx), await p.isAbstract(ctx)];
    }
    return out;
  };

  test('with the compatibility member: DEPRECATED is active and deprecated (upstream\'s answer); without it, inactive and not deprecated', async () => {
    const kept = await answers(build(true));
    const plain = await answers(build(false));
    // [inactive, deprecated, status text, notSelectable]
    expect(kept).toEqual({ A: [false, false, 'ACTIVE', false], B: [false, true, 'DEPRECATED', false], C: [true, false, 'DISCOURAGED', false],
      X: [true, false, 'gone', false], root: [false, false, null, true] });
    expect(plain).toEqual({ ...kept, B: [true, false, 'DEPRECATED', false] });
    // concept.active is derived: the builder stores it from the readings
    withStore(build(true), (S) => expect(S.activeCount).toBe(3));
    withStore(build(false), (S) => expect(S.activeCount).toBe(2));
  });

  test('unlisted: found by $lookup and by code, never by a filter, the whole system or the count', async () => {
    const f = build(true);
    const { p } = await provider(f);
    expect((await p.locate('X')).context).toBeTruthy();
    withStore(f, (S) => {
      expect(select(S, 'concept', 'is-a', 'root')).toEqual(['A', 'B', 'C', 'root']);
      const sel = new Compiler({ store: S }).selection([{ system: 'http://example.org/cs' }], [], false);
      expect(new Engine(S).run(sel, { offset: 0, count: -1 }).page(0, -1).length).toBe(4);
    });
    expect(p.totalCount()).toBe(4);
  });

  test('a conceptStatus naming no literal property, or an ignored reading without its entry, is refused', () => {
    const f = build(true);
    expect(() => openStore(withMeta(f, { conceptStatus: '[{"property": "parent", "values": {"x": ["inactive"]}}]' }))).toThrow(/conceptStatus names parent, which is no literal property/);
    expect(() => openStore(withMeta(f, { compatibility: '{"statusReadingsIgnored": [{"property": "kind", "values": {"header": ["inactive"]}}]}', conceptStatus: '[{"property": "STATUS", "values": {}}]' })))
      .toThrow(/statusReadingsIgnored names kind, which conceptStatus does not/);
  });
});

describe('how properties are reported (property columns, order)', () => {
  let file;
  beforeAll(() => {
    file = fixture((b, c) => {
      const site = b.property({ code: 'site', shape: 'link', presentation: { parts: ['description'] } });
      const area = b.property({ code: 'area', shape: 'link', fhirCode: 'region', alsoAskedAs: ['zone'], lookupRank: 1 });
      const flag = b.property({ code: 'flag', shape: 'link', trueValue: 'C', lookup: 'named' });
      const hidden = b.property({ code: 'hidden', shape: 'literal', fhirType: 'string', lookup: 'never', expansion: 'never' });
      const store = b.property({ code: 'store@x', shape: 'link', internal: true });
      const code = b.property({ code: 'alt', shape: 'identifier', valueSystem: 'http://other.org' });
      // links of A: area -> B (seq 1), site -> root (seq 2), site -> C (seq 0), site -> B (seq 3)
      b.link(c.A, area, c.B, { seq: 1 });
      b.link(c.A, site, c.root, { seq: 2 });
      b.link(c.A, site, c.C, { seq: 0 });
      b.link(c.A, site, c.B, { seq: 3 });
      b.link(c.A, flag, c.C);
      b.link(c.B, flag, c.A);
      b.link(c.A, store, c.B);
      b.literal(c.A, hidden, 'secret');
      b.identifier(code, 'Z9', c.A);
      b.mapping(c.A, { system: 'http://m.org', code: 'M1', relationship: 'equivalent' });
      b.item(c.A, { language: 'en', use: { system: 'u', code: 'rel' }, text: 'related one' });
    }, { reading: {
      meta: { implicitMaps: { base: 'http://example.org/cm/', maps: [['http://m.org', 'm']] } },
      rows: [{ code: 'parent', lookupRank: 0 }, { code: 'colour', lookupRank: 2 }],
      newProperties: [{ code: 'related', shape: 'item-use', fhirType: 'string' }, { code: 'm', shape: 'mapping', fhirType: 'Coding' }],
      uses: [{ code: 'rel', asProperty: 'related' }],
      mappingsByImplicitMaps: true,
      filters: [{ code: 'concept', operators: ALL_OPS, reads: 'concept' }],
    } });
  });

  test('$lookup: ranked rows first, links before literals before the rest; order.links by default property id, group, code', async () => {
    const { p } = await provider(file);
    // (then identifiers, mappings, item-use values)
    expect(await lookup(p, 'A')).toEqual(['parent=root', 'region=B', 'colour=red', 'site=B', 'site=C', 'site=root', 'alt=Z9', 'm=M1', 'related=related one']);
  });

  test('order.links stored: by link.seq', async () => {
    const { p } = await provider(withMeta(file, { order: '{"links": ["stored", "property-id", "group", "code"]}' }));
    expect((await lookup(p, 'A')).filter((x) => x.startsWith('site'))).toEqual(['site=C', 'site=root', 'site=B']);
  });

  test('fhir_code and also_asked_as; lookup named and never; true_value a boolean; internal never', async () => {
    const { p } = await provider(file);
    expect(await lookup(p, 'A', ['zone'])).toEqual(['region=B']);
    expect(await lookup(p, 'A', ['area'])).toEqual([]);
    expect(await lookup(p, 'A', ['flag'])).toEqual(['flag=true']);
    expect(await lookup(p, 'B', ['flag'])).toEqual(['flag=false']);
    expect(await lookup(p, 'A', ['hidden'])).toEqual([]);
    expect(await lookup(p, 'A', ['*'])).toContain('flag=true');
    expect((await lookup(p, 'A', ['*'])).some((x) => x.startsWith('store@x') || x.startsWith('hidden'))).toBe(false);
  });

  test('presentation: the target\'s display as description; an item-use row is no designation; a mapping row a Coding', async () => {
    const { p } = await provider(file);
    const params = [];
    await p.extendLookup((await p.locate('A')).context, ['site', 'm'], params);
    expect(params[0].part).toEqual([{ name: 'code', valueCode: 'site' }, { name: 'value', valueCode: 'B' }, { name: 'description', valueString: 'display B' }]);
    expect(params.find((x) => x.part[0].valueCode === 'm').part[1]).toEqual({ name: 'value', valueCoding: { system: 'http://m.org', code: 'M1' } });
    expect((await designations(p, 'A')).map((d) => d[0])).not.toContain('related one');
  });

  test('presentation of a mapping row: version and equivalence only where its parts say; neither part on another shape', async () => {
    const v = withSql(file, "UPDATE mapping SET version = '2024'");
    const value = async (f) => {
      const { p } = await provider(f);
      const params = [];
      await p.extendLookup((await p.locate('A')).context, ['m'], params);
      return params[0].part.slice(1);
    };
    expect(await value(v)).toEqual([{ name: 'value', valueCoding: { system: 'http://m.org', code: 'M1' } }]);
    expect(await value(withSql(v, `UPDATE property SET presentation = '{"parts":["equivalence","version"]}' WHERE code = 'm'`))).toEqual([
      { name: 'value', valueCoding: { system: 'http://m.org', version: '2024', code: 'M1' } },
      { name: 'subproperty', part: [{ name: 'code', valueCode: 'equivalence' }, { name: 'value', valueCode: 'equivalent' }] }]);
    expect(() => openStore(withSql(file, `UPDATE property SET presentation = '{"parts":["version"]}' WHERE code = 'site'`))).toThrow(/property site: presentation/);
  });

  test('expansion rows: named in request order; * by expansion_rank then the $lookup order; always on every row', async () => {
    const f = withSql(file, "UPDATE property SET expansion_rank = 0 WHERE code = 'colour'; UPDATE property SET expansion = 'always' WHERE code = 'parent'");
    const { p } = await provider(f);
    const ctx = (await p.locate('A')).context;
    expect((await p.properties(ctx, ['colour', 'zone'])).map((x) => x.code)).toEqual(['colour', 'region', 'parent']);
    expect((await p.properties(ctx, ['*'])).map((x) => x.code).slice(0, 2)).toEqual(['colour', 'parent']);
    expect(p.mandatoryExpansionProperties()).toEqual(['parent']);
  });

  test('a malformed reporting column is refused', () => {
    expect(() => openStore(withSql(file, "UPDATE property SET lookup = 'sometimes' WHERE code = 'site'"))).toThrow(/property site: lookup sometimes/);
    expect(() => openStore(withSql(file, "UPDATE property SET internal = 1 WHERE code = 'site'"))).toThrow(/property site: internal, and reported/);
    expect(() => openStore(withSql(file, "UPDATE property SET also_asked_as = '\"zone\"' WHERE code = 'area'"))).toThrow(/property area: also_asked_as/);
  });
});

describe('item uses: display role, the display in a requested language', () => {
  test('a use with role display is a display; language_display_rank gives the display in another language', async () => {
    const f = fixture((b, c) => {
      b.item(c.C, { language: 'de', use: { system: 'u', code: 'short' }, text: 'Kirsche kurz' });
      b.item(c.C, { language: 'de', use: { system: 'u', code: 'long' }, text: 'Kirsche lang' });
    }, { reading: { uses: [{ code: 'long', role: 'display', languageDisplayRank: 1 }, { code: 'short', languageDisplayRank: 2 }] } });
    const { p } = await provider(f);
    const ctx = (await p.locate('C')).context;
    expect(p.isDisplay({ use: { system: 'u', code: 'long' } })).toBe(true);
    expect(p.isDisplay({ use: { system: 'u', code: 'short' } })).toBe(false);
    expect(await p.display(ctx)).toBe('display C');
    const { Languages } = require('../../library/i18n/languages');
    p.displayLanguages = () => Languages.fromAcceptLanguage('de', op.i18n.languageDefinitions);
    expect(await p.display(ctx)).toBe('Kirsche lang');
  });
});

describe('filter rows', () => {
  let file;
  beforeAll(() => {
    file = fixture((b, c) => {
      const has = b.property({ code: 'has', shape: 'link' });
      const list = b.property({ code: 'member', shape: 'link', ordered: true });
      const std = b.property({ code: 'standard', shape: 'literal', fhirType: 'code' });
      const kind = b.property({ code: 'kind', shape: 'literal', fhirType: 'code' });
      b.link(c.A, has, c.C);
      b.link(c.B, has, c.root);
      b.link(c.root, list, c.B, { seq: 1 });
      b.link(c.root, list, c.A, { seq: 2 });
      b.literal(c.A, std, 'S');
      b.literal(c.B, std, 'S');
      b.literal(c.A, kind, 'Big');
      b.literal(c.C, kind, 'big');
      b.valueLabel(kind, 'Big', 'Large kind');
    }, { reading: {
      filters: [
        { code: 'concept', operators: ALL_OPS, reads: 'concept' },
        { code: 'has', operators: ['=', 'in', 'exists', 'regex'], reads: 'has', valuePrefix: 'ID:', valueAsDisplay: true },
        { code: 'KIND', operators: ['=', 'in'], reads: 'kind', codeAnyCase: true },
        { code: 'kindExact', operators: ['='], reads: 'kind', valueCase: 'exact', valueAsDisplay: true },
        { code: 'tint', operators: ['=', 'in'], reads: 'colour', whereLiteral: { standard: 'S' }, allowedValues: ['red', 'blue'] },
        { code: 'standard', operators: ['='], reads: 'standard' },
        { code: 'list', operators: ['='], reads: 'concept', thenLink: 'member', allowedValues: 'codes' },
        { codePattern: 'p:(.*)', operators: ['exists'], reads: '{1}' },
      ],
    } });
  });

  test('a filter that is no row, or an operator no row of the name takes, is not understood', () => {
    withStore(file, (S) => {
      expect(() => select(S, 'colour', '=', 'red')).toThrow('The filter "colour = red" is not understood or supported');
      expect(() => select(S, 'KIND', 'regex', 'x')).toThrow('not understood or supported');
    });
  });

  test('values: in with only empty items, exists other than true/false, a value outside allowed_values or without the prefix: not understood', () => {
    withStore(file, (S) => {
      expect(() => select(S, 'KIND', 'in', ' , ')).toThrow('not understood');
      expect(() => select(S, 'has', 'exists', 'yes')).toThrow('not understood');
      expect(() => select(S, 'tint', '=', 'green')).toThrow('not understood');
      expect(() => select(S, 'has', '=', 'C')).toThrow('not understood');
      expect(() => select(S, 'list', '=', 'nope')).toThrow('not understood');
    });
  });

  test('value_prefix, value_as_display (a target\'s display), code_any_case, value_case, value labels, where_literal', () => {
    withStore(file, (S) => {
      expect(select(S, 'has', '=', 'ID:C')).toEqual(['A']);
      expect(select(S, 'has', '=', 'ID:display root')).toEqual(['B']);
      expect(select(S, 'has', 'regex', 'ID:display r.*')).toEqual(['B']);
      expect(select(S, 'has', 'exists', 'false')).toEqual(['C', 'X', 'root']);
      expect(select(S, 'kind', '=', 'big')).toEqual(['A', 'C']);
      expect(select(S, 'kindExact', '=', 'big')).toEqual(['C']);
      expect(select(S, 'kindExact', '=', 'large KIND')).toEqual(['A']);
      expect(select(S, 'tint', 'in', 'red,blue')).toEqual(['A', 'B']);
    });
  });

  test('then_link: the targets of the links from what the row read; a code_pattern capture names the property', () => {
    withStore(file, (S) => {
      expect(select(S, 'list', '=', 'root')).toEqual(['A', 'B']);
      expect(select(S, 'p:has', 'exists', 'true')).toEqual(['A', 'B']);
      expect(select(S, 'p:nothing', 'exists', 'true')).toEqual([]);
    });
  });

  test('operator of: taken in a row\'s operators, never a filter; a row with only of names no filter', () => {
    const f = withSql(file, `UPDATE filter SET operators = '["=","in","of"]' WHERE code = 'standard';
      INSERT INTO filter (id, code, operators, reads, value_case) VALUES (99, 'up', '["of"]', '"parent"', 'any')`);
    withStore(f, (S) => {
      expect(select(S, 'standard', '=', 'S')).toEqual(['A', 'B']);
      expect(() => select(S, 'standard', 'of', 'S')).toThrow('not understood');
      expect(() => select(S, 'up', '=', 'root')).toThrow('The filter "up = root" is not understood or supported');
      expect(() => select(S, 'up', 'of', 'root')).toThrow('not understood');
    });
  });

  test('a malformed row is refused at open', () => {
    expect(() => openStore(withSql(file, "UPDATE filter SET reads = '\"nothing\"' WHERE code = 'standard'"))).toThrow(/reads nothing, which is no property of the catalog/);
    expect(() => openStore(withSql(file, "UPDATE filter SET operators = '[\"sideways\"]' WHERE code = 'standard'"))).toThrow(/operators/);
    expect(() => openStore(withSql(file, "INSERT INTO filter (id, code, operators, reads) VALUES (99, 'standard', '[\"=\"]', '\"standard\"')"))).toThrow(/shares an operator/);
  });
});

describe('filter rows told apart by value_prefix; identifier rows read by value', () => {
  let file;
  beforeAll(() => {
    file = fixture((b, c) => {
      const rel = b.property({ code: 'rel', shape: 'link' });
      b.link(c.A, rel, c.C);
      b.link(c.B, rel, c.root);
      // two identifier schemes (internal: storage only) and their union; one scheme with no rows
      const x1 = b.property({ code: 'X:rel:1', shape: 'identifier', bySubject: false });
      const x2 = b.property({ code: 'X:rel:2', shape: 'identifier', bySubject: false });
      const u = b.property({ code: 'X:rel', shape: 'union' });
      b.propertyMember(u, x1);
      b.propertyMember(u, x2);
      b.property({ code: 'X:other', shape: 'identifier', bySubject: false });
      b.identifier(x1, '77', c.B);
      b.identifier(x2, '77', c.C);
      b.identifier(x2, '78', c.A);
      b.property({ code: 'other', shape: 'link' });
    }, { reading: {
      rows: [{ codeContains: 'X:', internal: true }],
      filters: [
        { code: 'concept', operators: ALL_OPS, reads: 'concept' },
        { each: { codes: ['rel', 'other'] }, operators: ['=', 'in', 'not-in'], valuePrefix: 'C:' },
        { each: { codes: ['rel', 'other'] }, operators: ['=', 'in', 'not-in'], valuePrefix: 'X:', reads: 'X:{code}' },
      ],
    } });
  });

  test('each value is read by the row whose prefix it has; in is the union, not-in its complement', () => {
    withStore(file, (S) => {
      expect(S.filterRows('rel', '=').map((h) => [h.row.prefix, h.row.reads])).toEqual([['C:', ['rel']], ['X:', ['X:rel']]]);
      expect(select(S, 'rel', '=', 'C:C')).toEqual(['A']);
      expect(select(S, 'rel', '=', 'X:77')).toEqual(['B', 'C']);
      expect(select(S, 'rel', '=', 'X:78')).toEqual(['A']);
      expect(select(S, 'rel', '=', 'X:79')).toEqual([]);
      expect(select(S, 'rel', 'in', 'C:root,X:78')).toEqual(['A', 'B']);
      expect(select(S, 'rel', 'not-in', 'C:root,X:78')).toEqual(['C', 'X', 'root']);
      expect(select(S, 'other', '=', 'X:77')).toEqual([]);
      for (const [op, v] of [['=', '77'], ['in', 'X:77,77'], ['in', 'Y:1'], ['=', '']]) expect(() => select(S, 'rel', op, v)).toThrow('not understood');
      // the internal rows are no filter's name
      expect(() => select(S, 'X:rel', '=', 'X:77')).toThrow('not understood');
    });
  });

  test('rows of one name sharing an operator need prefixes no value has both of; a union of identifier and other rows is refused', () => {
    const add = (prefix, ops = '["="]') => withSql(file, `INSERT INTO filter (id, code, operators, reads, value_prefix) VALUES (99, 'rel', '${ops}', '"rel"', ${prefix == null ? 'NULL' : `'${prefix}'`})`);
    expect(() => withStore(add('Z:'), () => null)).not.toThrow();
    expect(() => openStore(add(null))).toThrow(/values could be read by both/);
    expect(() => openStore(add('X:7'))).toThrow(/values could be read by both/);
    expect(() => openStore(add('Z:', '["exists"]'))).not.toThrow();
    expect(() => openStore(withSql(file, "INSERT INTO filter (id, code, operators, reads) VALUES (99, 'X:rel', '[\"=\"]', '\"X:rel\"')"))).toThrow(/named by the internal property X:rel/);
    const mixed = withSql(file, "INSERT INTO property_member SELECT u.id, l.id FROM property u, property l WHERE u.code = 'X:rel' AND l.code = 'rel'");
    expect(() => openStore(mixed)).toThrow(/a union of identifier and other rows/);
    // the builder refuses to finish such files
    expect(() => fixture((b) => {
      const u = b.property({ code: 'u', shape: 'union' });
      b.propertyMember(u, b.property({ code: 'i', shape: 'identifier', bySubject: false }));
      b.propertyMember(u, b.property({ code: 'l', shape: 'link' }));
    })).toThrow(/a union of identifier and other rows/);
    expect(() => fixture(null, { reading: { filters: [{ code: 'colour', operators: ['='], reads: 'colour', valuePrefix: 'A' },
      { code: 'colour', operators: ['='], reads: 'colour', valuePrefix: 'AB' }] } })).toThrow(/values could be read by both/);
  });
});

describe('designations (the display first, compatibility.designationUse)', () => {
  const build = (compat) => fixture((b, c) => {
    b.item(c.C, { language: 'en', text: 'cherry preferred', preferred: true });
    b.item(c.C, { language: 'en', use: { system: 'http://example.org/use', code: 'syn', display: 'Synonym' }, text: 'display C' });
    b.item(c.C, { language: 'en', use: { system: 'http://example.org/use', code: 'syn', display: 'Synonym' }, text: 'old cherry', active: false });
  }, { reading: { meta: compat ? { compatibility: compat } : {} } });

  test('the display first (in the code system\'s language), then every item: preferredForLanguage for a preferred item without a use, inactive ones marked', async () => {
    const { p } = await provider(build(null));
    expect((await designations(p, 'C')).slice(1)).toEqual([['cherry preferred', 'en', 'preferredForLanguage', 'active'], ['display C', 'en', 'syn', 'active'], ['old cherry', 'en', 'syn', 'inactive']]);
    expect((await designations(p, 'C'))[0].slice(0, 2)).toEqual(['display C', 'en']);
    // an item that repeats the display, or another item, is still listed
    expect((await designations(p, 'B')).map((d) => d[0])).toEqual(['display B', 'banana tree', 'banana tree']);
  });

  test('an item that is the display designation (its text, in its language, preferred) is not listed again; one that differs in any of those is', async () => {
    const f = fixture((b, c) => {
      b.item(c.root, { language: 'en', text: 'display root', preferred: true });                  // the display designation
      b.item(c.root, { language: 'de', text: 'display root', preferred: true });                  // another language
      b.item(c.root, { language: 'en', text: 'display root' });                                   // not preferred
      b.item(c.root, { language: 'en', text: 'display root', preferred: true, active: false });   // inactive
    });
    const { p } = await provider(f);
    expect(await designations(p, 'root')).toEqual([
      ['display root', 'en', 'preferredForLanguage', 'active'], ['display root', 'de', 'preferredForLanguage', 'active'],
      ['display root', 'en', null, 'active'], ['display root', 'en', 'preferredForLanguage', 'inactive']]);
  });

  test('displayDesignation is no longer a member', () => {
    expect(() => build({ displayDesignation: 'always' })).toThrow();
  });

  test('designationUse none: no use from the item\'s kind (a preferred item still preferredForLanguage)', async () => {
    const { p } = await provider(build({ designationUse: 'none' }));
    expect((await designations(p, 'C')).slice(1).map((d) => d[2])).toEqual(['preferredForLanguage', null, null]);
  });
});

describe('versions, implicit value sets and maps, expansion limits, lookup name', () => {
  test('version: exact by default; prefix; partial; describe release-date', async () => {
    const exact = (await provider(fixture())).p;
    expect(exact.versionMatches('1')).toBe(true);
    expect(exact.versionMatches('')).toBe(false);
    const f = fixture((b) => { b.systems[0].version = '2.81'; b.systems[0].releaseDate = '2026-03-02'; },
      { reading: { meta: { version: { match: 'prefix', describe: 'release-date' } } } });
    const { f: fac, p } = await provider(f);
    // (prefix: a start that ends where a part does)
    expect(p.versionMatches('2')).toBe(true);
    expect(p.versionMatches('2.81')).toBe(true);
    expect(p.versionMatches('2.8')).toBe(false);
    expect(p.versionMatches('2.9')).toBe(false);
    expect(p.versionMatches('2.81.1')).toBe(false);
    expect(p.versionIsMoreDetailed('2.8', '2.81')).toBe(false);
    expect(fac.getPartialVersion()).toBeNull();
    expect(fac.describeVersion('2.81')).toBe('02-Mar 2026');
    const g = fixture((b) => { b.systems[0].version = 'http://e.org/7/version/2025'; }, { reading: { meta: { version: { match: 'prefix', partial: '/version/' } } } });
    const { f: gf, p: gp } = await provider(g);
    expect(gf.getPartialVersion()).toBe('http://e.org/7');
    expect(gp.versionIsMoreDetailed('http://e.org/7', 'http://e.org/7/version/2025')).toBe(true);
    // a '-' is a part's end only where it is the partial separator (#546: OMOP's test cut is not
    // its release; a CPT update is its year's)
    const dated = fixture((b) => { b.systems[0].version = '20260829-test'; }, { reading: { meta: { version: { match: 'prefix' } } } });
    const { p: dp } = await provider(dated);
    expect(dp.versionMatches('20260829')).toBe(false);
    expect(dp.versionMatches('2026')).toBe(false);
    expect(dp.versionMatches('20260829-test')).toBe(true);
    const update = fixture((b) => { b.systems[0].version = '2027-1'; }, { reading: { meta: { version: { match: 'prefix', partial: '-' } } } });
    const { f: uf, p: up } = await provider(update);
    expect(uf.getPartialVersion()).toBe('2027');
    expect(up.versionMatches('2027')).toBe(true);
    expect(up.versionMatches('202')).toBe(false);
    expect(up.versionMatches('2')).toBe(false);
    expect(up.versionMatches('2027-')).toBe(false);
    expect(up.versionIsMoreDetailed('2027', '2027-1')).toBe(true);
  });

  test('implicitValueSets: the first template whose url and v match; mustBeCode; include with {v}; enumerate in the filter\'s order', async () => {
    const f = fixture((b, c) => {
      const list = b.property({ code: 'member', shape: 'link', ordered: true });
      b.link(c.root, list, c.B, { seq: 1 });
      b.link(c.root, list, c.A, { seq: 2 });
      b.concept('A-1', { display: 'display A-1' });
    }, { reading: {
      meta: { implicitValueSets: [
        { url: 'http://example.org/vs', name: 'All', include: {} },
        { url: 'http://example.org/vs/{v}', v: '^r', mustBeCode: true, enumerate: { property: 'list', op: '=', value: '{v}' } },
        { url: 'http://example.org/vs/{v}', mustBeCode: true, name: 'Below{v_}', description: 'below {display}', include: { filter: [{ property: 'concept', op: 'is-a', value: '{v}' }] } },
      ] },
      filters: [{ code: 'concept', operators: ALL_OPS, reads: 'concept' }, { code: 'list', operators: ['='], reads: 'concept', thenLink: 'member' }],
    } });
    const { f: fac } = await provider(f);
    const allVs = await fac.buildKnownValueSet('http://example.org/vs');
    expect(allVs).toMatchObject({ name: 'All', version: '1', compose: { include: [{ system: 'http://example.org/cs' }] } });
    expect(allVs.compose.include[0].version).toBeUndefined();
    const rootVs = await fac.buildKnownValueSet('http://example.org/vs/root');
    expect(rootVs.compose.include[0].concept).toEqual([{ code: 'B' }, { code: 'A' }]);
    expect(rootVs.compose.include[0].version).toBeUndefined();
    const aVs = await fac.buildKnownValueSet('http://example.org/vs/A');
    expect(aVs).toMatchObject({ name: 'BelowA', description: 'below display A',
      compose: { include: [{ filter: [{ property: 'concept', op: 'is-a', value: 'A' }] }] } });
    expect(aVs.compose.include[0].version).toBeUndefined();
    expect(await fac.buildKnownValueSet('http://example.org/vs/A-1')).toMatchObject({ name: 'BelowA_1', description: 'below display A-1' });
    expect(await fac.buildKnownValueSet('http://example.org/vs/nope')).toBeNull();
  });

  test('captured filter row for unknown property: exists false selects all concepts, exists true selects none', async () => {
    const f = fixture((b, c) => {
      const s = b.property({ code: 'known', shape: 'identifier', fhirType: 'code' });
      b.identifier(s, 'id-a', c.A);
    }, { reading: {
      filters: [{ codePattern: '^mapped:([a-z0-9]+)$', operators: ['exists'], reads: '{1}' }],
    } });
    const { p } = await provider(f);
    const run = async (prop, v) => {
      const prep = await p.getPrepContext(true);
      await p.filter(prep, true, prop, 'exists', v);
      const [set] = await p.executeFilters(prep);
      return set.bm.size;
    };
    const total = p.store.conceptCount;
    expect(await run('mapped:known', 'true')).toBe(1);
    expect(await run('mapped:known', 'false')).toBe(total - 1);
    expect(await run('mapped:unknown', 'true')).toBe(0);
    expect(await run('mapped:unknown', 'false')).toBe(total);
  });

  test('implicitMaps maps: {base}{key} over the mapping rows of the system, both ways', async () => {
    const f = fixture((b, c) => {
      b.mapping(c.A, { system: 'http://m.org', code: 'M1', display: 'em one', relationship: 'equivalent' });
    }, { reading: { meta: { implicitMaps: { base: 'http://example.org/cm/', maps: [['http://m.org', 'm']] } }, newProperties: [{ code: 'm', shape: 'mapping', fhirType: 'Coding' }], mappingsByImplicitMaps: true } });
    const { f: fac, p } = await provider(f);
    const cm = await fac.findImplicitConceptMap('http://example.org/cm/m');
    expect(cm.url).toBe('http://example.org/cm/m');
    expect(await p.getTranslations(cm, { system: 'http://example.org/cs', code: 'A' })).toEqual([{ map: cm.vurl, system: 'http://m.org', code: 'M1', display: 'em one', relationship: 'equivalent' }]);
    expect((await p.getTranslations(cm, { system: 'http://m.org', code: 'M1' })).map((t) => t.code)).toEqual(['A']);
    expect(await fac.findImplicitConceptMap('http://example.org/cm/x')).toBeNull();
    // forwardOnly: from this system only; translationDisplayIsSourceDisplay: the translated concept's display
    const g = withMeta(f, { implicitMaps: '{"base": "http://example.org/cm/", "maps": [["http://m.org", "m"]], "forwardOnly": true}',
      compatibility: '{"translationDisplayIsSourceDisplay": true}' });
    const { f: gac, p: q } = await provider(g);
    const gm = await gac.findImplicitConceptMap('http://example.org/cm/m');
    expect(gm.jsonObj.group.map((x) => [x.source, x.target])).toEqual([['http://example.org/cs', 'http://m.org']]);
    expect(await q.getTranslations(gm, { system: 'http://example.org/cs', code: 'A' })).toEqual([{ map: gm.vurl, system: 'http://m.org', code: 'M1', display: 'display A', relationship: 'equivalent' }]);
    expect(await q.getTranslations(gm, { system: 'http://m.org', code: 'M1' })).toEqual([]);
    const maps = [];
    await gac.findImplicitConceptMaps(maps, 'http://m.org', null, 'http://example.org/cs');
    expect(maps).toEqual([]);
    await gac.findImplicitConceptMaps(maps, 'http://example.org/cs', null, 'http://m.org');
    expect(maps.map((m) => m.url)).toEqual(['http://example.org/cm/m']);
  });

  test('expansionLimits: maxCodes is the expandLimitation (the usual path counts it); wholeSystem refuse: 422 too-costly CODESYSTEM_TOO_LARGE_TO_ITERATE', async () => {
    const limited = (await provider(fixture(null, { reading: { meta: { expansionLimits: { maxCodes: 2 } } } }))).p;
    expect(limited.expandLimitation()).toBe(2);
    expect(limited.handlesSelecting()).toBe(false);
    const refusing = (await provider(fixture(null, { reading: { meta: { expansionLimits: { wholeSystem: 'refuse' } } } }))).p;
    const expected = {
      statusCode: 422,
      cause: 'too-costly',
      issueCode: 'too-costly',
      msgId: 'CODESYSTEM_TOO_LARGE_TO_ITERATE',
      message: "The code system 'http://example.org/cs' is too large to iterate",
      diagnostics: undefined,
    };
    await expect(refusing.processSelection({}, [{ system: 'http://example.org/cs' }], [], false, 0, 10)).rejects.toMatchObject(expected);
    await expect(refusing.iterator(null)).rejects.toMatchObject(expected);
    await expect(refusing.iteratorAll()).rejects.toMatchObject(expected);
    await expect(refusing.nextContext(null)).rejects.toMatchObject(expected);
    expect(await refusing.processSelection({}, [{ system: 'http://example.org/cs' }], [], false, 0, 0)).toBeNull();
  });

  test('lookupNameIsTitle; unknownCodeMessageId; lookupOmitsTextDefinitions; generalizesLeavesOutFocus', async () => {
    const f = fixture((b, c) => b.item(c.A, { kind: 1, language: 'en', text: 'a definition', preferred: true }), { reading: {
      meta: { compatibility: { lookupNameIsTitle: true, unknownCodeMessageId: { id: 'Unknown_Code_in_Version', params: ['code', 'system', 'version'] } } },
      filters: [{ code: 'concept', operators: ALL_OPS, reads: 'concept' }] } });
    const { p } = await provider(f);
    expect(p.lookupName()).toBe('The Example System');
    // the message the file names, from the server's translations, its params in order
    expect((await p.locate('nope')).message).toBe("Unknown code 'nope' in the CodeSystem 'http://example.org/cs' version '1'");
    expect(await p.definition((await p.locate('A')).context)).toBe('a definition');
    const g = withMeta(f, { compatibility: '{"lookupOmitsTextDefinitions": true, "generalizesLeavesOutFocus": true}' });
    const q = (await provider(g)).p;
    expect(q.lookupName()).toBe('Example');
    expect(await q.definition((await q.locate('A')).context)).toBeNull();
    withStore(f, (S) => expect(select(S, 'concept', 'generalizes', 'C')).toEqual(['A', 'C', 'root']));
    withStore(g, (S) => expect(select(S, 'concept', 'generalizes', 'C')).toEqual(['A', 'root']));
  });
});

describe('contracts checked by the builder; cheap id checks at open', () => {
  const { checkContracts } = require('../../tx/importers/sqlite-v2/builder');
  let base;
  beforeAll(() => { base = fixture(null, { reading: { meta: { search: { names: { items: {} }, shortlist: 200 } }, filters: [{ code: 'colour', operators: PROP_OPS, reads: 'colour' }] } }); });
  /** a writable copy changed by sql, its contracts checked */
  const broken = (sql) => {
    const f = path.join(dir, `c${++seq}.db`);
    fs.copyFileSync(base, f);
    const w = new Database(f);
    if (typeof sql === 'function') sql(w); else w.exec(sql);
    return () => { try { checkContracts(w); } finally { w.close(); } };
  };

  test('a finished file keeps every contract', () => {
    const db = new Database(base, { readonly: true });
    try { expect(checkContracts(db)).toBe(true); } finally { db.close(); }
  });

  test('each contract a builder checks', () => {
    expect(broken('UPDATE concept SET id = 99 WHERE id = (SELECT max(id) FROM concept)')).toThrow(/contract: concept ids are not exactly 1\.\.5/);
    expect(broken('UPDATE concept SET active = 0 WHERE id = 1')).toThrow(/contract: the active concepts are not exactly 1\.\.4/);
    expect(broken('UPDATE property SET subsumption = 1')).toThrow(/contract: more than one property with subsumption = 1/);
    expect(broken("UPDATE ix_word SET ids = x'0000' WHERE word = '' AND lang = 'en'")).toThrow(/contract: ix_word counts row of en is 2 bytes, not 12/);
    expect(broken("DELETE FROM meta WHERE key = 'ix.ix_word.stemmers'")).toThrow(/contract: ix_word language .* has no entry in meta ix.ix_word.stemmers/);
    expect(broken("DELETE FROM meta WHERE key = 'search'")).toThrow(/ix_word rows in a file without meta search/);
    expect(broken("INSERT OR REPLACE INTO meta VALUES ('order', '{\"expansion\": [\"stored\"]}')")).toThrow(/uses the stored order without ix_order rank and ids/);
    expect(broken("INSERT OR REPLACE INTO meta VALUES ('behaviour.grammar', '\"snomed\"')")).toThrow(/behaviour\.grammar is a key of an earlier revision/);
    expect(broken("UPDATE meta SET value = '[\"identifier-text\"]' WHERE key = 'requires'")).toThrow(/written before the fhir-reading revision/);
    expect(broken("UPDATE property SET internal = 1 WHERE code = 'colour'")).toThrow(/internal, and reported/);
    expect(broken("UPDATE filter SET reads = '\"nothing\"'")).toThrow(/reads nothing, which is no property/);
    expect(broken('DROP INDEX item_concept')).toThrow(/contract: the index item_concept is missing/);
    // node:sqlite's SQLite has no STAT4, so ANALYZE writes sqlite_stat1 only; a file analyzed by a
    // SQLite with STAT4 has the table, made here as that SQLite makes it
    expect(broken((w) => {
      w._db.enableDefensive(false);
      w.exec('PRAGMA writable_schema = ON; CREATE TABLE sqlite_stat4(tbl, idx, neq, nlt, ndlt, sample); PRAGMA writable_schema = OFF');
    })).toThrow(/contract: sqlite_stat4 is present/);
  });

  test('the builder refuses to finish a file that breaks one (a kind 4 set holding its own anchor)', () => {
    const descendants = broken((w) => {
      const { RoaringBitmap32 } = require('roaring-js');
      const [value] = w.prepare('SELECT value FROM ix_set WHERE kind = 4 LIMIT 1').raw().get();
      const bm = new RoaringBitmap32([value]);
      w.prepare('UPDATE ix_set SET data = ?, card = 1 WHERE kind = 4 AND value = ?').run(Buffer.from(bm.serialize('portable')), value);
    });
    expect(descendants).toThrow(/include the concept itself/);
  });

  test('code_system keeps case_sensitive, hierarchy_meaning, release_date; isCaseSensitive reads case_sensitive', () => {
    const insensitive = fixture((b) => { b.systems[0].caseSensitive = false; });
    withStore(insensitive, (S) => expect(S.caseSensitive).toBe(false));
    withStore(base, (S) => expect(S.caseSensitive).toBe(true));
  });

  test('a reader refuses a file whose concept or item ids are out of range', () => {
    expect(() => openStore(withSql(base, 'UPDATE code_system SET concept_count = concept_count + 1 WHERE served = 1'))).toThrow(/concept ids are not 1\.\.6 \(concept_count\)/);
  });
});

describe('integrity facts written by the builder; verify.js checks a file on request', () => {
  const { spawnSync } = require('child_process');
  const VERIFY = path.join(__dirname, '../../tx/importers/sqlite-v2/verify.js');
  const run = (file) => spawnSync(process.execPath, [VERIFY, file], { encoding: 'utf8' });
  let base;
  beforeAll(() => { base = fixture(); });

  test('the builder writes meta integrity: items, schema and catalog digests (the catalog with the filter rows)', () => {
    const db = new Database(base, { readonly: true });
    try {
      const v = JSON.parse(db.prepare("SELECT value FROM meta WHERE key = 'integrity'").pluck().get());
      expect(Object.keys(v)).toEqual(['items', 'schema', 'catalog']);
      expect(v.items).toBe(db.prepare('SELECT count(*) FROM item').pluck().get());
      const I = require('../../tx/sqlite-v2/integrity');
      expect(v.schema).toBe(I.schemaDigest(db));
      expect(I.CATALOG.map(([t]) => t)).toContain('filter');
    } finally { db.close(); }
  });

  test('a finished file passes; corrupted copies fail with a non-zero exit, naming the check', () => {
    const r = run(base);
    expect(r.stdout).toMatch(/^ok {3}contracts/m);
    expect(r.status).toBe(0);
    const filterRow = withSql(base, "UPDATE filter SET operators = '[\"=\"]' WHERE code = 'colour'");
    expect(run(filterRow).stdout).toMatch(/^FAIL integrity: catalog digest/m);
    expect(run(filterRow).status).toBe(1);
    const meta = withMeta(base, { order: '{"expansion": ["sideways"]}' });
    expect(run(meta).stdout).toMatch(/^FAIL meta: .*meta order = .*sideways/m);
    expect(run(path.join(dir, 'no-such.db')).status).toBe(1);
  });
});

describe('catalog id and name; a file without a hierarchy', () => {
  test('the stored id as it is is the CodeSystem id (x-...); its name the catalog name; none without an id', async () => {
    const a = (await provider(fixture((b) => { b.systems[0].resource = { resourceType: 'CodeSystem', id: 'x-example-1', name: 'EX 1' }; }))).f;
    const n = (await provider(fixture())).f;
    expect('x-' + a.id()).toBe('x-example-1');
    expect(a.name()).toBe('EX 1');
    expect(n.id()).toBeNull();
    expect(n.name()).toBe('Example');
  });

  test('a file with no hierarchy property: not-subsumed, even for the same code; no ancestors', async () => {
    const dest = path.join(dir, 'flat.db');
    const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/flat', version: '1' });
    b.concept('a');
    b.concept('b');
    b.finish();
    const { p } = await provider(dest);
    expect(await p.subsumesTest('a', 'a')).toBe('not-subsumed');
    expect(await p.subsumesTest('a', 'b')).toBe('not-subsumed');
    expect([...(await p.ancestorsOf('a'))]).toEqual([]);
  });
});

describe('hardening and contract regressions', () => {
  test('meta.requires accepts equivalent sets in any JSON array order', () => {
    const { checkContracts } = require('../../tx/importers/sqlite-v2/builder');
    const base = fixture();
    const reordered = withSql(base, 'UPDATE meta SET value = \'["fhir-reading","identifier-text"]\' WHERE key = \'requires\'');
    const db = new Database(reordered, { readonly: true });
    try { expect(checkContracts(db)).toBe(true); } finally { db.close(); }
    const { verifyFile } = require('../../tx/importers/sqlite-v2/verify');
    const rep = verifyFile(reordered);
    expect(rep.find((c) => c.check === 'contracts').ok).toBe(true);
    expect(rep.find((c) => c.check === 'meta').ok).toBe(true);
  });

  test('builder accepts fhirType date directly and rejects non-strict booleans and integers', () => {
    const dest = path.join(dir, 'typed.db');
    const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/typed', version: '1' });
    const dt = b.property({ code: 'release-date', shape: 'literal', fhirType: 'date' });
    const flag = b.property({ code: 'flag', shape: 'literal', fhirType: 'boolean' });
    const count = b.property({ code: 'count', shape: 'literal', fhirType: 'integer' });
    const c = b.concept('A', { display: 'Alpha' });
    b.literal(c, dt, '2026-01-01');
    b.literal(c, flag, true);
    b.literal(c, count, '42');
    expect(() => b.literal(c, flag, 'bogus')).toThrow(/not a boolean/);
    expect(() => b.literal(c, flag, ' ')).toThrow(/not a boolean/);
    expect(() => b.literal(c, count, '1.5')).toThrow(/not an integer/);
    expect(() => b.literal(c, count, ' ')).toThrow(/not an integer/);
    expect(() => b.literal(c, count, true)).toThrow(/not an integer/);
    b.finish();
    const { verifyFile } = require('../../tx/importers/sqlite-v2/verify');
    expect(verifyFile(dest).every((r) => r.ok)).toBe(true);
  });

  test('csvObjects throws on an unbalanced quote at EOF', async () => {
    const { csvObjects } = require('../../tx/importers/sqlite-v2/text');
    const bad = path.join(dir, 'unbalanced.csv');
    fs.writeFileSync(bad, 'a,b\n1,"unterminated\n');
    const readAll = async () => {
      const out = [];
      for await (const row of csvObjects(bad)) out.push(row);
      return out;
    };
    await expect(readAll()).rejects.toThrow(/unbalanced CSV quote at EOF/);
  });

  test('firstGroup ignores escaped parentheses and character classes in filter.code_pattern', () => {
    const { firstGroup } = require('../../tx/sqlite-v2/schema-contract');
    expect(firstGroup('^\\(foo\\)$')).toBeNull();
    expect(firstGroup('^[(]foo[)]$')).toBeNull();
    expect(firstGroup('^(?:foo)$')).toBeNull();
    expect(firstGroup('^\\((foo)\\)$')).toBe('foo');
    // a named group is JavaScript's group 1; lookarounds are not groups
    expect(firstGroup('^(?<attr>\\d+)=x$')).toBe('\\d+');
    expect(firstGroup('^(?<=a)(b)$')).toBe('b');
    expect(firstGroup('^(?<!a)(b)$')).toBe('b');
    expect(firstGroup('^(?<attr>\\d+)(x)$')).toBe('\\d+');
    expect(firstGroup('^(?:a)(?<n>b(c))$')).toBe('b(c)');
    const base = fixture();
    const bad = withSql(base, "INSERT INTO filter (code, operators, reads, code_pattern, value_case) VALUES (NULL, '[\"=\"]', '\"{1}\"', '^\\(foo\\)$', 'exact')");
    expect(() => openStore(bad)).toThrow(/reads \{1\} without a capture group/);
  });

  test('store.js does not export a global Engine registry', () => {
    const storeMod = require('../../tx/sqlite-v2/store');
    expect(storeMod.registry).toBeUndefined();
  });

  test('SqliteV2Factory.load() closes the store handle if post-open setup throws', async () => {
    const { SqliteV2Factory } = require('../../tx/sqlite-v2/provider');
    const base = fixture();
    const stored = withMeta(base, { order: '{"expansion":["stored"]}' });
    const f = new SqliteV2Factory(op.i18n, stored);
    f._systemOrder = () => { throw new Error('boom-after-open'); };
    await expect(f.load()).rejects.toThrow('boom-after-open');
    expect(f.store).toBeTruthy();
    expect(f.store.db.open).toBe(false);
  });

  test('text search with codeMatch number-prefix handles leading zeros and guards maxLen <= 0 without scanning', () => {
    const { search } = require('../../tx/sqlite-v2/text-index');
    const dest = path.join(dir, 'num-zero.db');
    const b = new TerminologyBuilder(dest, { overwrite: true, importer: 'test' });
    b.codeSystem({ uri: 'http://example.org/num', version: '1', defaultLanguage: 'en' });
    for (const code of ['100', '200', '300']) {
      const c = b.concept(code, { display: `item ${code}` });
      b.item(c, { language: 'en', text: `item ${code}`, preferred: true });
    }
    b.reading({ meta: { search: { names: { display: 'en' }, codeMatch: 'number-prefix', codeHits: 'first' } } });
    b.finish();
    const S = openStore(dest);
    try {
      const lenSpy = jest.spyOn(S, 'codesUpToLength');
      expect(Array.from(search(S, '0'.repeat(18), 'en').ids)).toEqual([]);
      expect(lenSpy).not.toHaveBeenCalled();
      // Leading zero with maxLen > 0 preserves cs-snomed.js numeric-range parity
      expect(search(S, '0', 'en').ids).toHaveLength(3);
      expect(lenSpy).toHaveBeenCalledTimes(1);
      expect(search(S, '10', 'en').ids).toHaveLength(1);
      lenSpy.mockRestore();
    } finally {
      S.close();
    }
  });

  test('lookup _enrichPropertyDetails propagates non-not-found errors and ignores not-found', async () => {
    const LookupWorker = require('../../tx/workers/lookup');
    const makeParams = () => [{ name: 'property', part: [
      { name: 'code', valueCode: 'source' },
      { name: 'value', valueCoding: { system: 'http://example.org/target', code: 'X' } },
    ] }];
    const notFoundWorker = {
      findCodeSystem: async () => { const e = new Error('missing'); e.type = 'not-found'; throw e; },
    };
    const p1 = makeParams();
    await LookupWorker.prototype._enrichPropertyDetails.call(notFoundWorker, p1, 0, { properties: ['source.details'] });
    expect(p1[0].part).toHaveLength(2);

    const boomWorker = {
      findCodeSystem: async () => { const e = new Error('db down'); e.type = 'exception'; throw e; },
    };
    await expect(LookupWorker.prototype._enrichPropertyDetails.call(boomWorker, makeParams(), 0, { properties: ['source.details'] }))
      .rejects.toThrow('db down');
  });
});
