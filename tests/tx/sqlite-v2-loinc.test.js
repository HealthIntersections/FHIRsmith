'use strict';

// LOINC on sqlite-v2: the importer (tx/importers/import-loinc-v2.module.js) and the LOINC
// dialect (tx/sqlite-v2/dialects.js) over the LOINC test fixture in tx/data/loinc, through the
// real router and the provider API.
//
// The fixture gets small additions in a temporary copy, so the cases have something to find:
// an externally defined answer list (a row with no AnswerStringId, as AnswerList.csv in 2.83 has
// 65 of) linked to a term, a third-party copyright notice on one term, and a row in LL744-4 for
// an answer whose external code is on that list's row only (as LA11840-8's SNOMED CT code is in 2.83).

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const Database = require('../../library/sql/better-sqlite3');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { importLoincV2 } = require('../../tx/importers/import-loinc-v2.module');
const { splitCsv } = require('../../tx/importers/sqlite-v2/text');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { countingTracer } = require('./sqlite-v2-counting-tracer');
const { SqliteV2Provider } = require('../../tx/sqlite-v2/provider');

const L = 'http://loinc.org';
const SRC = path.resolve(__dirname, '../../tx/data/loinc');
const VERSION = '2.80-test';
const EXT_LIST = 'LL1892-0'; // externally defined: no answers
const COPYRIGHT_TERM = '595-9';
const LATE_MAPPED = 'LA32972-4'; // in LL6136-7 with no external code, then in LL744-4 with one

let app, tx, dir, v2;

const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
const csvLine = (fields) => fields.map(q).join(',');

/** the fixture, with the two additions */
function buildFixture(dest) {
  fs.cpSync(SRC, dest, { recursive: true });
  const loinc = path.join(dest, 'LoincTable', 'Loinc.csv');
  const lines = fs.readFileSync(loinc, 'utf8').split(/\r?\n/);
  const header = splitCsv(lines[0]);
  const col = header.indexOf('EXTERNAL_COPYRIGHT_NOTICE');
  const k = lines.findIndex((l) => l.startsWith(q(COPYRIGHT_TERM) + ','));
  const row = splitCsv(lines[k]);
  row[col] = 'Copyright (c) A Third Party. Used by permission.';
  lines[k] = csvLine(row);
  fs.writeFileSync(loinc, lines.join('\n'));
  // AnswerListId, AnswerListName, AnswerListOID, ExtDefinedYN, ExtDefinedAnswerListCodeSystem,
  // ExtDefinedAnswerListLink, AnswerStringId, LocalAnswerCode, LocalAnswerCodeSystem, SequenceNumber,
  // DisplayText, ExtCodeId, ExtCodeDisplayName, ExtCodeSystem, ExtCodeSystemVersion,
  // ExtCodeSystemCopyrightNotice, SubsequentTextPrompt, Description, Score
  const answers = path.join(dest, 'AccessoryFiles', 'AnswerFile', 'AnswerList.csv');
  fs.writeFileSync(answers, fs.readFileSync(answers, 'utf8').replace(/\s*$/, '') + '\n' +
    csvLine(['LL744-4', 'Detected|Not det', '1.3.6.1.4.1.12009.10.1.3226', 'N', '', '', LATE_MAPPED, '', '', '3', 'Not met',
      '9990001000', 'Not met (synthetic)', 'http://snomed.info/sct', 'http://snomed.info/sct/900000000000207008/version/20240701', '', '', '', '']) + '\n' +
    csvLine([EXT_LIST, 'ICD-9_ICD-10', '1.3.6.1.4.1.12009.10.1.1892', 'Y', 'ICD-10', 'http://www.who.int/classifications/icd10',
    '', '', '', '', '', '', '', '', '', '', '', '', '']) + '\n');
  const links = path.join(dest, 'AccessoryFiles', 'AnswerFile', 'LoincAnswerListLink.csv');
  const body = fs.readFileSync(links, 'utf8').replace(/\s*$/, '');
  fs.writeFileSync(links, body + '\n' + csvLine(['10332-5', 'Cortisol', EXT_LIST, 'ICD-9_ICD-10', 'EXAMPLE', '']) + '\n');
}

/** serve http://loinc.org from this factory only */
function use(f) {
  const p = tx.endpoints[0].provider;
  for (const key of [...p.codeSystemFactories.keys()]) if (key === L || key.startsWith(L + '|')) p.codeSystemFactories.delete(key);
  p.codeSystemFactories.set(L, f);
  p.codeSystemFactories.set(L + '|' + f.version(), f);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
}

const vs = (include, exclude) => ({ resourceType: 'ValueSet', status: 'active', compose: Object.assign({ include }, exclude ? { exclude } : {}) });
const filterVs = (...filters) => vs([{ system: L, filter: filters.map(([property, op, value]) => ({ property, op, value })) }]);

function params(o) {
  const parameter = [];
  for (const [name, v] of Object.entries(o)) {
    if (name === 'valueSet') parameter.push({ name, resource: v });
    else if (Array.isArray(v)) for (const x of v) parameter.push({ name, valueString: x });
    else if (typeof v === 'number') parameter.push({ name, valueInteger: v });
    else if (typeof v === 'boolean') parameter.push({ name, valueBoolean: v });
    else if (name === 'url') parameter.push({ name, valueUri: v });
    else parameter.push({ name, valueString: v });
  }
  return { resourceType: 'Parameters', parameter };
}

async function expand(o) {
  const res = await request(app).post('/tx/r5/ValueSet/$expand').send(params(o));
  if (res.status !== 200) return { status: res.status, text: (res.body.issue || []).map((i) => i.details?.text || i.diagnostics).join('; ') };
  return res.body.expansion;
}
const codes = (e) => (e.contains || []).map((c) => c.code);
const sorted = (a) => [...a].sort();

const sortedJson = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b))));

/** a Parameters body as an order-free list of name=value (parts flattened) */
function flatParams(body) {
  const val = (p) => p.valueCode ?? p.valueString ?? p.valueBoolean ?? p.valueInteger ?? p.valueUri ?? p.valueDecimal ??
    (p.valueCoding && sortedJson(p.valueCoding)) ?? (p.valueCodeableConcept && JSON.stringify(p.valueCodeableConcept));
  const one = (p) => p.part ? p.name + '(' + sorted(p.part.map(one)).join(',') + ')' : p.name + '=' + val(p);
  return sorted((body.parameter || []).map((p) => (p.resource ? p.name + ':' + JSON.stringify(p.resource.issue || p.resource) : one(p))));
}

beforeAll(async () => {
  app = await getTestApp();
  tx = getTxModule();
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-loinc-'));
  buildFixture(path.join(dir, 'src'));
  await importLoincV2({ source: path.join(dir, 'src'), dest: path.join(dir, 'v2.db'), version: VERSION, overwrite: true, log: () => {} });
  v2 = await loadSqliteV2Factory(tx.i18n, path.join(dir, 'v2.db'));
  use(v2);
}, 180000);

afterAll(async () => {
  await shutdownTestApp();
  if (v2) v2.store.close();
  if (dir) fs.rmSync(dir, { recursive: true, force: true });
});

// ---- the importer -------------------------------------------------------------------------

describe('LOINC v2 importer over the test fixture', () => {
  let db;
  beforeAll(() => {
    db = new Database(path.join(dir, 'v2.db'), { readonly: true });
  });
  afterAll(() => { db.close(); });
  const id = (code) => db.prepare('SELECT id FROM concept WHERE code = ?').pluck().get(code);
  const links = (code, prop) => db.prepare(`SELECT t.code FROM link l JOIN concept s ON s.id = l.subject_id
    JOIN concept t ON t.id = l.target_id JOIN property p ON p.id = l.property_id WHERE s.code = ? AND p.code = ? ORDER BY t.code`).pluck().all(code, prop);

  test('every term, part, answer list, answer and hierarchy node once', () => {
    const cs = db.prepare('SELECT * FROM code_system WHERE served = 1').get();
    // 322 terms + 147 parts + 4 answer lists (one externally defined) + 8 answers + 3 hierarchy-only nodes
    expect([cs.uri, cs.version, cs.concept_count, cs.active_count]).toEqual([L, VERSION, 484, 475]);
    const v2Codes = db.prepare('SELECT code FROM concept').pluck().all();
    expect(new Set(v2Codes).size).toBe(v2Codes.length);
  });

  test('an externally defined answer list is a code with no answers, and no blank code', () => {
    expect(id('')).toBeUndefined();
    expect(db.prepare('SELECT display FROM concept WHERE code = ?').pluck().get(EXT_LIST)).toBe('ICD-9_ICD-10');
    expect(links(EXT_LIST, 'Answer')).toEqual([]);
    expect(links(EXT_LIST, 'answers-for')).toEqual(['10332-5']);
    // a list's members are its Answer links
    expect(db.prepare("SELECT count(*) FROM link WHERE subject_id = ? AND property_id = (SELECT id FROM property WHERE code = 'Answer')")
      .pluck().get(id(EXT_LIST))).toBe(0);
  });

  test('an answer\'s external code on a later list\'s row is kept, once', () => {
    const v = db.prepare('SELECT m.system, m.version, m.code, m.display, m.relationship FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE c.code = ?')
      .all(LATE_MAPPED);
    expect(v).toEqual([{ system: 'http://snomed.info/sct', version: 'http://snomed.info/sct/900000000000207008/version/20240701',
      code: '9990001000', display: 'Not met (synthetic)', relationship: 'equivalent' }]);
    // an answer mapped on its first row only, in one list
    expect(db.prepare('SELECT count(*) FROM mapping m JOIN concept c ON c.id = m.concept_id WHERE c.code = ?').pluck().get('LA6576-8')).toBe(1);
  });

  test('inactive iff DISCOURAGED or DEPRECATED; STATUS literal on terms and parts', () => {
    expect(db.prepare('SELECT code FROM concept WHERE active = 0 ORDER BY code').pluck().all())
      .toEqual(['10550-2', '14320-6', '17969-7', '22760-3', '41741-0', '42569-4', '42806-0', '5927-9', '629-6']);
    const status = db.prepare(`SELECT l.value FROM literal l JOIN property p ON p.id = l.property_id
      WHERE l.subject_id = ? AND p.code = 'STATUS'`).pluck();
    expect(status.all(id('22760-3'))).toEqual(['DISCOURAGED']);
    expect(status.all(id('10550-2'))).toEqual(['DEPRECATED']);
    expect(status.all(id('LP7786-9'))).toEqual(['ACTIVE']);
  });

  test('the FHIR reading: meta keys, the catalog\'s reading columns, item uses, filter rows, mappings by map key', () => {
    const meta = Object.fromEntries(db.prepare("SELECT key, value FROM meta WHERE key NOT LIKE 'provenance.%'").raw().all());
    expect(JSON.parse(meta.requires)).toEqual(['identifier-text', 'fhir-reading']);
    expect(JSON.parse(meta.conceptStatus)).toEqual([{ property: 'STATUS', values: { DISCOURAGED: ['inactive'], DEPRECATED: ['inactive', 'deprecated'] } }]);
    expect(JSON.parse(meta.order)).toEqual({ expansion: ['stored'], searchTies: ['display', 'stored'], links: ['stored', 'property-id', 'group', 'code'] });
    expect(JSON.parse(meta.search)).toEqual({ names: { display: 'en', items: { designations: true, excludeUses: ['RELATEDNAMES2'] } } });
    expect(meta.compatibility).toBeUndefined();
    expect(JSON.parse(meta.codeLink)).toBe('https://loinc.org/{code}/');
    expect(Object.keys(meta).filter((k) => k.startsWith('behaviour.') || ['linkOrder', 'searchTieBreak', 'ix.ix_word.names'].includes(k))).toEqual([]);
    const col = (code) => db.prepare('SELECT shape, lookup, expansion, lookup_rank, internal, also_asked_as FROM property WHERE code = ?').get(code);
    expect(col('CLASS')).toMatchObject({ lookup: 'default', lookup_rank: 0 });
    expect(col('METHOD_TYP')).toMatchObject({ lookup_rank: 60 });
    expect(col('Answer')).toMatchObject({ lookup_rank: 80, also_asked_as: '["answer-list"]' });
    expect(col('answers-for')).toMatchObject({ lookup_rank: 85 });
    expect(col('child')).toMatchObject({ lookup_rank: 90 });
    expect(col('STATUS')).toMatchObject({ lookup_rank: 110 });
    expect(col('CLASSTYPE')).toMatchObject({ lookup_rank: 100 });
    expect(col('ancestor')).toMatchObject({ lookup: 'never', expansion: 'never', lookup_rank: null });
    expect(col('Answer|answers-for')).toMatchObject({ shape: 'union', internal: 1, lookup: 'never' });
    expect(col('RELATEDNAMES2')).toMatchObject({ shape: 'item-use', lookup_rank: 120 });
    expect(col('sct')).toMatchObject({ shape: 'mapping', lookup_rank: 130 });
    expect(db.prepare('SELECT code, role, as_property, language_display_rank FROM item_use WHERE role IS NOT NULL OR as_property IS NOT NULL OR language_display_rank IS NOT NULL ORDER BY code').raw().all())
      .toEqual([['DisplayName', null, null, 3], ['LONG_COMMON_NAME', 'display', null, 1], ['LinguisticVariantDisplayName', 'display', null, null],
        ['RELATEDNAMES2', null, 'RELATEDNAMES2', null], ['SHORTNAME', 'display', null, 2]]);
    // 52 rows, one per link and literal, then LOINC's own nine
    const filters = db.prepare('SELECT code, operators, reads, then_link FROM filter ORDER BY id').raw().all();
    expect(filters).toHaveLength(61);
    expect(filters.slice(52).map((f) => f[0])).toEqual(['answers-for', 'answers-for', 'STATUS', 'copyright', 'ancestor', 'concept', 'code', 'LIST', 'answer-list']);
    expect(filters[52]).toEqual(['answers-for', '["=","in"]', '["concept","answers-for"]', 'Answer']);
    // every mapping row of a mapped system belongs to its map key's row
    expect(db.prepare(`SELECT count(*) FROM mapping m LEFT JOIN property p ON p.id = m.property_id
      WHERE m.system = 'http://snomed.info/sct' AND (p.code IS NOT 'sct')`).pluck().get()).toBe(0);
    expect(db.prepare("SELECT count(*) FROM mapping WHERE system = 'http://snomed.info/sct'").pluck().get()).toBeGreaterThan(0);
  });

  test('properties: part links, literals, hierarchy and answer properties; the inverse and closure rows', () => {
    const defs = Object.fromEntries(db.prepare('SELECT code, shape, subsumption FROM property').all().map((r) => [r.code, [r.shape, r.subsumption]]));
    for (const p of ['COMPONENT', 'PROPERTY', 'TIME_ASPCT', 'SYSTEM', 'SCALE_TYP', 'METHOD_TYP', 'CLASS', 'Answer', 'answers-for']) expect(defs[p]).toEqual(['link', 0]);
    for (const p of ['CLASSTYPE', 'ORDER_OBS', 'EXAMPLE_UNITS', 'UNITSREQUIRED', 'Copyright', 'STATUS']) expect(defs[p]).toEqual(['literal', 0]);
    expect(defs.parent).toEqual(['link', 1]);
    const row = (code) => db.prepare(`SELECT p.code, i.code AS inverse_of, (SELECT count(*) FROM filter f WHERE f.code = p.code) AS filters, p.ordered
      FROM property p LEFT JOIN property i ON i.id = p.inverse_of WHERE p.code = ?`).get(code);
    expect(row('child')).toEqual({ code: 'child', inverse_of: 'parent', filters: 1, ordered: 0 });
    expect(row('AnswerList')).toEqual({ code: 'AnswerList', inverse_of: 'Answer|answers-for', filters: 1, ordered: 0 });
    expect(db.prepare("SELECT c.code FROM property_member m JOIN property p ON p.id = m.parent_id JOIN property c ON c.id = m.child_id WHERE p.code = 'Answer|answers-for' ORDER BY c.code").pluck().all()).toEqual(['Answer', 'answers-for']);
    expect(row('Answer').ordered).toBe(1);
    expect(db.prepare("SELECT a.code FROM property h JOIN property a ON a.id = h.closure_from WHERE h.code = 'parent'").pluck().get()).toBe('ancestor');
    expect(db.prepare("SELECT value, display FROM value_label WHERE property_id = (SELECT id FROM property WHERE code = 'CLASSTYPE') ORDER BY value").raw().all())
      .toEqual([['1', 'Laboratory class'], ['2', 'Clinical class'], ['3', 'Claims attachment'], ['4', 'Surveys']]);
    // 10332-5: the six axes from LoincPartLink_Primary, CLASS from Loinc.csv
    const axes = Object.fromEntries(['COMPONENT', 'PROPERTY', 'TIME_ASPCT', 'SYSTEM', 'SCALE_TYP', 'CLASS'].map((p) => [p, links('10332-5', p)]));
    // (its CLASS, CHAL, has no CLASS part in the fixture: no link)
    expect(axes).toEqual({ COMPONENT: ['LP305473-3'], PROPERTY: ['LP6827-2'], TIME_ASPCT: ['LP6960-1'], SYSTEM: ['LP7576-4'], SCALE_TYP: ['LP7753-9'], CLASS: [] });
    expect(links('6298-4', 'CLASS')).toEqual(['LP7786-9']);
    // the third-party notice, on that term only
    expect(db.prepare(`SELECT c.code FROM literal l JOIN concept c ON c.id = l.subject_id
      JOIN property p ON p.id = l.property_id WHERE p.code = 'Copyright' AND l.value != ''`).pluck().all()).toEqual([COPYRIGHT_TERM]);
  });

  test('answer lists: Answer links, members in SequenceNumber order, answers-for links', () => {
    expect(links('LL6136-7', 'Answer')).toEqual(['LA10105-7', 'LA32971-6', 'LA32972-4', 'LA9040-2']);
    // the SequenceNumber is the Answer link's seq
    const members = db.prepare(`SELECT c.code, l.seq FROM link l JOIN concept c ON c.id = l.target_id
      WHERE l.subject_id = ? AND l.property_id = (SELECT id FROM property WHERE code = 'Answer') ORDER BY l.seq`).raw().all(id('LL6136-7'));
    expect(members).toEqual([['LA32971-6', 1], ['LA32972-4', 2], ['LA9040-2', 3], ['LA10105-7', 4]]);
    expect(links('LL360-9', 'answers-for')).toEqual(['100041-3', '100865-5', '101448-9', '106016-9', '107188-5', '95675-5']);
  });

  test('hierarchy: parent links from IMMEDIATE_PARENT, ancestors from PATH_TO_ROOT', () => {
    expect(links('LP31398-8', 'parent')).toEqual(['LP7786-9']);
    // LP14355-9 is listed under two paths; one parent link
    expect(links('LP14355-9', 'parent')).toEqual(['LP31398-8']);
    // LP14492-0 has two parents (as 666 concepts do in LOINC 2.83): the hierarchy is not a tree
    expect(links('LP14492-0', 'parent')).toEqual(['LP31398-8', 'LP7786-9']);
  });

  test('designations: English names, consumer names, every linguistic variant language', () => {
    const langs = db.prepare('SELECT DISTINCT language FROM item ORDER BY language').pluck().all();
    const files = fs.readdirSync(path.join(SRC, 'AccessoryFiles', 'LinguisticVariants')).map((f) => /^([a-z]{2})([A-Z]{2})\d+LinguisticVariant/.exec(f)).filter(Boolean).map((m) => `${m[1]}-${m[2]}`);
    expect(files.length).toBeGreaterThan(10);
    expect(langs).toEqual(sorted(['en-US', ...files]));
    const uses = db.prepare(`SELECT DISTINCT u.code FROM item d JOIN item_use u ON u.use_id = d.use_id WHERE d.concept_id = ? ORDER BY u.code`).pluck().all(id('10332-5'));
    expect(uses).toEqual(expect.arrayContaining(['ConsumerName', 'LONG_COMMON_NAME', 'RELATEDNAMES2', 'SHORTNAME']));
  });

  test('numbering: concept ids, not main\'s CodeKey; active ids first, ancestors before descendants', () => {
    // the id is the builder's own numbering; main's CodeKey order is kept apart, in ix_order
    expect(db.prepare("SELECT count(*) FROM pragma_table_info('concept') WHERE name IN ('code_key', 'main_seq', 'seq')").pluck().get()).toBe(0);
    expect(db.prepare('SELECT max(id) FROM concept WHERE active = 1').pluck().get()).toBe(475);
    expect(db.prepare('SELECT min(id) FROM concept WHERE active = 0').pluck().get()).toBe(476);
    const bad = db.prepare(`SELECT count(*) FROM link l JOIN property p ON p.id = l.property_id
      JOIN concept s ON s.id = l.subject_id JOIN concept t ON t.id = l.target_id
      WHERE p.subsumption = 1 AND s.active = 1 AND t.active = 1 AND t.id >= s.id`).pluck().get();
    expect(bad).toBe(0);
  });

  // the LOINC file order is kept as the ix_order arrays (derived-by-importer)
  test('ix_order walk: every concept once', () => {
    const { fromBlobs } = { fromBlobs: (name) => { const b = Buffer.concat(db.prepare('SELECT data FROM main.ix_order WHERE name = ? ORDER BY block').pluck().all(name)); return new Uint32Array(b.buffer, b.byteOffset, b.length / 4); } };
    const walk = fromBlobs('walk');
    expect(new Set(walk).size).toBe(484);
  });

  test('ix_order: the answer orders are stored at import, and the provider reads them from the file', () => {
    const rows = new Map(db.prepare('SELECT name, CAST(group_concat(data, \'\' ORDER BY block) AS BLOB) FROM main.ix_order GROUP BY name').raw().all());
    // active: the walk's active concepts, stored as the inactive terms are not at its end
    expect([...rows.keys()].sort()).toEqual(['active', 'ids', 'rank', 'walk']);
    const arr = (k) => { const b = rows.get(k); return [...new Uint32Array(b.buffer, b.byteOffset, b.length / 4)]; };
    expect(arr('active')).toEqual(arr('walk').filter((id) => id <= 475));
    const o = v2.engine._order;
    expect([o.stored, o.hasWalk]).toEqual([true, true]);
    expect([...o.rank]).toEqual(arr('rank'));
    expect([...o.ids]).toEqual(arr('ids'));
    expect([...o.walk]).toEqual(arr('walk'));
    expect(new Set(o.walk).size).toBe(484);
  });

});

// ---- the dialect, through the router ------------------------------------------------------

describe('LOINC v2 dialect', () => {
  test('a filter is served by the engine (one selection)', async () => {
    const sel = jest.spyOn(SqliteV2Provider.prototype, 'processSelection');
    try {
      const before = sel.mock.calls.length;
      const e = await expand({ valueSet: filterVs(['CLASS', '=', 'CHEM']) });
      expect(sel.mock.calls.length - before).toBe(1);
      expect(codes(e)).toHaveLength(64);
    } finally { sel.mockRestore(); }
  });

  test('CodeSystem/x-loinc<version>: read and search give the placeholder', async () => {
    const read = await request(app).get(`/tx/r5/CodeSystem/x-loinc${VERSION}`);
    const search = await request(app).get(`/tx/r5/CodeSystem?url=${encodeURIComponent(L)}`);
    const hits = (search.body.entry || []).map((e) => e.resource).filter((c) => c.url === L);
    expect(read.status).toBe(200);
    expect(read.body.id).toBe(`x-loinc${VERSION}`);
    expect(hits.map((c) => ({ id: c.id, version: c.version, name: c.name }))).toEqual([{ id: `x-loinc${VERSION}`, version: VERSION, name: 'LOINC' }]);
  });

  // [filter, expected count]
  const FILTERS = [
    [['COMPONENT', '=', 'LP14082-9'], 209],
    [['COMPONENT', '=', 'Bacteria'], 209], // by the part's name
    [['COMPONENT', 'in', 'LP14082-9,LP15098-4'], 263],
    [['COMPONENT', 'regex', '.*Potassium.*'], 55],
    [['CLASS', '=', 'LP7786-9'], 64],
    [['CLASS', '=', 'CHEM'], 64],
    [['SCALE_TYP', '=', 'LP7753-9'], 25],
    [['METHOD_TYP', 'exists', 'true'], 24],
    [['SYSTEM', 'exists', 'false'], 431],
    [['STATUS', '=', 'DEPRECATED'], 7],
    [['STATUS', '=', 'TRIAL'], 2],
    [['STATUS', '=', 'DISCOURAGED'], 2],
    [['parent', '=', 'LP31398-8'], 3],
    [['ancestor', '=', 'LP7786-9'], 9],
    [['ancestor', 'in', 'LP7786-9,LP14082-9'], 13],
    [['concept', 'is-a', 'LP7786-9'], 10],
    [['concept', 'descendent-of', 'LP7786-9'], 9],
    [['code', 'is-a', 'LP31398-8'], 4],
    [['answers-for', '=', '100041-3'], 2], // a term: its lists' answers
    [['answers-for', '=', 'LL360-9'], 2], // a list: its answers
    [['answers-for', '=', '10332-5'], 0], // an externally defined list only
    [['LIST', '=', 'LL6136-7'], 4],
    [['LIST', '=', EXT_LIST], 0],
    [['copyright', '=', 'LOINC'], 483],
    [['copyright', '=', '3rdParty'], 1],
    [['ORDER_OBS', '=', 'Observation'], 48],
    [['CLASSTYPE', '=', '2'], 9],
    [['CLASSTYPE', '=', 'Clinical class'], 9],
    // in is the union of = each value (main since #386): a part name, a literal value, a CLASSTYPE number
    [['COMPONENT', 'in', 'Bacteria,LP15098-4'], 263],
    [['CLASSTYPE', 'in', '2,Clinical class'], 9],
    [['ORDER_OBS', 'in', 'Observation,Both'], 318],
    [['answers-for', 'in', '100041-3,LL360-9'], 2],
    [['CLASSTYPE', 'regex', 'Clin.*'], 9],
    [['child', '=', 'LP31398-8'], 1], // the parents of the part
    [['child', 'exists', 'true'], 14],
    [['STATUS', 'exists', 'false'], 15], // lists, answers and parts with no status
    [['parent', 'regex', 'Bact.*'], 5],
  ];
  test.each(FILTERS)('$expand %j: %d codes', async (f, n) => {
    const r = await expand({ valueSet: filterVs(f), count: 1000 });
    expect(r.status).toBeUndefined();
    expect(r.total ?? codes(r).length).toBe(n);
    expect(codes(r).length).toBe(n);
  });

  // a compose with a second system is not handed to the engine whole: expand.js iterates each
  // filter through the filter API, and the engine lists its members in the same order
  const GENDER = { system: 'http://hl7.org/fhir/administrative-gender', concept: [{ code: 'male' }] };
  test.each(FILTERS.filter(([, n]) => n > 1))('$expand %j beside another system: the same codes in the same order as alone', async (f) => {
    const r = await expand({ valueSet: vs([{ system: L, filter: [{ property: f[0], op: f[1], value: f[2] }] }, GENDER]), count: 1000 });
    expect(r.status).toBeUndefined();
    expect(codes(r).slice(0, -1)).toEqual(codes(await expand({ valueSet: filterVs(f), count: 1000 })));
    expect(codes(r).slice(-1)).toEqual(['male']);
  });

  test('$expand: two filters intersect, an exclude subtracts', async () => {
    const two = await expand({ valueSet: filterVs(['CLASS', '=', 'CHEM'], ['SCALE_TYP', '=', 'LP7753-9']) });
    expect(codes(two)).toHaveLength(10);
    const ex = await expand({ valueSet: vs([{ system: L, filter: [{ property: 'CLASS', op: '=', value: 'CHEM' }] }],
      [{ system: L, filter: [{ property: 'SCALE_TYP', op: '=', value: 'LP7753-9' }] }]) });
    expect(codes(ex)).toHaveLength(54);
    expect(sorted([...codes(two), ...codes(ex)])).toEqual(sorted(codes(await expand({ valueSet: filterVs(['CLASS', '=', 'CHEM']) }))));
  });

  test.each([
    [['COMPONENT', 'is-a', 'LP14082-9']], [['concept', 'not-in', '6298-4']], [['concept', 'generalizes', '6298-4']],
    [['concept', 'child-of', 'LP7786-9']], [['concept', 'regex', '62.*']], [['code', 'in', '6298-4']], [['STATUS', 'in', 'ACTIVE']],
    [['STATUS', '=', 'active']], [['STATUS', '=', 'NotStated']], [['display', '=', 'Potassium']], [['RELATEDNAMES2', '=', 'K']], [['COMPONENT', 'exists', 'maybe']],
  ])('$expand %j: a filter LOINC does not support is refused', async (f) => {
    const r = await expand({ valueSet: filterVs(f) });
    expect(r.status).toBeGreaterThanOrEqual(400);
  });

  test('$expand answer-list = [answer]: the lists the answer is in (UP-645, cs-loinc.test.js expectations)', async () => {
    for (const [value, want] of [['LA9040-2', ['LL6136-7']], ['LA6576-8', ['LL360-9']], ['LL6136-7', []], ['LA0000-0', []]]) {
      const r = await expand({ valueSet: filterVs(['answer-list', '=', value]) });
      expect(r.status).toBeUndefined();
      expect(sorted(codes(r))).toEqual(want);
    }
    const check = async (f, code) => {
      const res = await request(app).post('/tx/r5/ValueSet/$validate-code').send({ resourceType: 'Parameters', parameter: [
        { name: 'valueSet', resource: filterVs(f) }, { name: 'system', valueUri: L }, { name: 'code', valueCode: code }] });
      expect(res.status).toBe(200);
      return flatParams(res.body).includes('result=true');
    };
    expect(await check(['answer-list', '=', 'LA9040-2'], 'LL6136-7')).toBe(true);
    expect(await check(['answer-list', '=', 'LA9040-2'], 'LL360-9')).toBe(false);
  });

  test.each([
    [['LIST', '=', 'LL6136-7']], [['LIST', '=', 'LL360-9']], [['answers-for', '=', 'LL6136-7']], [['answers-for', '=', '100041-3']],
    [['AnswerList', '=', 'LL360-9']], [['AnswerList', '=', 'LL6136-7']],
  ])('$expand %j: some codes', async (f) => {
    const r = await expand({ valueSet: filterVs(f), count: 1000 });
    expect(r.status).toBeUndefined();
    expect(codes(r).length).toBeGreaterThan(0);
  });

  test('$expand LIST = a code LOINC does not have: refused', async () => {
    const r = await expand({ valueSet: filterVs(['LIST', '=', 'LL0000-0']) });
    expect(r.status).toBeGreaterThanOrEqual(400);
  });

  test('$expand of an answer list\'s implicit value set: the list\'s order', async () => {
    const r = await expand({ url: 'http://loinc.org/vs/LL6136-7' });
    expect(codes(r)).toEqual(['LA32971-6', 'LA32972-4', 'LA9040-2', 'LA10105-7']);
  });

  test('$expand of a part\'s implicit value set: its descendants', async () => {
    const r = await expand({ url: 'http://loinc.org/vs/LP7786-9' });
    expect(codes(r)).toHaveLength(9);
    expect(codes(r)).not.toContain('LP7786-9');
  });

  test('$expand displays in another language', async () => {
    const nl = await expand({ valueSet: filterVs(['COMPONENT', '=', 'LP15098-4']), displayLanguage: 'nl-NL' });
    expect(nl.contains.find((c) => c.code === '6298-4').display).toBe('Kalium [mol/volume] in bloed');
  });

  test('$expand text filter', async () => {
    expect(codes(await expand({ url: 'http://loinc.org/vs', filter: 'glucose' }))).toEqual(['LP14635-4', '104597-0']);
  });

  test('processSelection takes a `concept in` list whose codes are all known, and leaves one with an unknown code to the usual path', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    const p2 = await v2.build(new OperationContext('en', tx.i18n), []);
    const inc = (value) => [{ system: L, filter: [{ property: 'concept', op: 'in', value }] }];
    const known = await p2.processSelection(null, inc('6298-4, 10332-5'), [], false, -1, -1);
    expect(known).not.toBeNull();
    expect(known.total).toBe(2);
    expect(await p2.processSelection(null, inc('6298-4,NOPE-3'), [], false, -1, -1)).toBeNull();
  });

  test('a supplement\'s property: $expand and $lookup report it, with its uri (A12)', async () => {
    const supp = { resourceType: 'CodeSystem', url: 'http://example.org/cs/loinc-supp', version: '1.0', status: 'active', content: 'supplement', supplements: L,
      property: [{ code: 'localNote', uri: 'http://example.org/prop/localNote', type: 'string' }],
      concept: [{ code: '10332-5', property: [{ code: 'localNote', valueString: 'note from supplement' }] }] };
    const common = [{ name: 'useSupplement', valueCanonical: supp.url }, { name: 'tx-resource', resource: supp }, { name: 'property', valueCode: 'localNote' }];
    const r = await (async () => {
      const e = await request(app).post('/tx/r5/ValueSet/$expand').send({ resourceType: 'Parameters', parameter: [
        { name: 'valueSet', resource: vs([{ system: L, concept: [{ code: '10332-5' }] }]) }, ...common] });
      const l = await request(app).post('/tx/r5/CodeSystem/$lookup').send({ resourceType: 'Parameters', parameter: [
        { name: 'system', valueUri: L }, { name: 'code', valueCode: '10332-5' }, ...common] });
      return { declared: e.body.expansion.property, listed: e.body.expansion.contains[0].property,
        lookup: l.body.parameter.filter((p) => p.name === 'property' && p.part[0].valueCode === 'localNote').map((p) => p.part) };
    })();
    expect(r).toEqual({
      declared: [{ code: 'localNote', uri: 'http://example.org/prop/localNote' }],
      listed: [{ code: 'localNote', valueString: 'note from supplement' }],
      lookup: [[{ name: 'code', valueCode: 'localNote' }, { name: 'value', valueString: 'note from supplement' }]]
    });
  });

  test('$expand whole system: every code; activeOnly drops the DISCOURAGED and DEPRECATED terms', async () => {
    const all = await expand({ valueSet: vs([{ system: L }]), count: 1000 });
    expect(all.total).toBe(484);
    const act = await expand({ valueSet: vs([{ system: L }]), count: 1000, activeOnly: true });
    expect(act.total).toBe(475);
    expect(codes(act)).not.toContain('22760-3');
    expect(codes(act)).not.toContain('10550-2');
    // count=0: the total only, the size of the expansion it stands for - without the inactive terms (A9)
    const n = await expand({ valueSet: vs([{ system: L }]), count: 0, activeOnly: true });
    expect([n.total, n.contains]).toEqual([475, undefined]);
  });

  test('$expand paging: every page is a slice of the full expansion, with the same total', async () => {
    const full = codes(await expand({ valueSet: vs([{ system: L }]), count: 1000 }));
    for (const [offset, count] of [[0, 10], [100, 20], [315, 15], [470, 50], [484, 5]]) {
      const page = await expand({ valueSet: vs([{ system: L }]), offset, count });
      expect([page.total, page.offset]).toEqual([484, offset]);
      expect(codes(page)).toEqual(full.slice(offset, offset + count));
    }
    const f = filterVs(['COMPONENT', '=', 'LP14082-9']);
    const fullF = codes(await expand({ valueSet: f, count: 1000 }));
    const pages = [];
    for (let offset = 0; offset < fullF.length; offset += 50) pages.push(...codes(await expand({ valueSet: f, offset, count: 50 })));
    expect(pages).toEqual(fullF);
  });

  test('$lookup 10332-5: part properties, literals and designations', async () => {
    const res = await request(app).get(`/tx/r5/CodeSystem/$lookup?system=${L}&code=10332-5&property=*`);
    const f = flatParams(res.body);
    expect(f).toEqual(expect.arrayContaining(['property(code=COMPONENT,description=Cortisol^pre 250 ug corticotropin IM,value=LP305473-3)', 'property(code=SCALE_TYP,description=Qn,value=LP7753-9)',
      'property(code=CLASSTYPE,description=Laboratory class,value=1)', 'property(code=UNITSREQUIRED,value=Y)', 'property(code=ORDER_OBS,value=Observation)',
      'property(code=STATUS,value=ACTIVE)', 'property(code=AnswerList,description=ICD-9_ICD-10,value=LL1892-0)', 'property(code=RELATEDNAMES2,language=nl-NL,value=adrenocorticotroop hormoon; adrenocorticotrofine; corticotrofine)']));
    expect(f.some((p) => p.startsWith('designation(') && p.includes('value=Cortis pre 250 ug ACTH IM SerPl-mCnc'))).toBe(true);
  });

  // a code-valued property carries the display of the code it names as its description; CLASS
  // stays a string property with the part code as partCode
  test('$lookup: code-valued properties have the named code\'s display as their description', async () => {
    for (const [code, prop, value, description] of [['10332-5', 'COMPONENT', 'LP305473-3', 'Cortisol^pre 250 ug corticotropin IM'],
      ['LP14355-9', 'parent', 'LP31398-8', 'Renal function'], ['10332-5', 'AnswerList', 'LL1892-0', 'ICD-9_ICD-10']]) {
      const res = await request(app).get(`/tx/r5/CodeSystem/$lookup?system=${L}&code=${code}&property=${prop}`);
      expect(flatParams(res.body).filter((p) => p.startsWith('property('))).toContain(`property(code=${prop},description=${description},value=${value})`);
    }
  });

  test('ValueSet/$validate-code against filters: in and out', async () => {
    const check = async (f, code) => {
      const res = await request(app).post('/tx/r5/ValueSet/$validate-code').send({ resourceType: 'Parameters', parameter: [
        { name: 'valueSet', resource: filterVs(f) }, { name: 'system', valueUri: L }, { name: 'code', valueCode: code }] });
      expect(res.status).toBe(200);
      return flatParams(res.body).includes('result=true');
    };
    expect(await check(['COMPONENT', '=', 'LP14082-9'], '595-9')).toBe(true);
    expect(await check(['COMPONENT', '=', 'LP14082-9'], '6298-4')).toBe(false);
    expect(await check(['answers-for', '=', '100041-3'], 'LA6576-8')).toBe(true);
    expect(await check(['ancestor', '=', 'LP7786-9'], 'LP7786-9')).toBe(false);
    expect(await check(['copyright', '=', '3rdParty'], COPYRIGHT_TERM)).toBe(true);
    expect(await check(['COMPONENT', 'regex', '.*Potassium.*'], '6298-4')).toBe(true);
  });

  test('$subsumes from the component hierarchy', async () => {
    for (const [a, b, outcome] of [['LP7786-9', '6298-4', 'subsumes'], ['6298-4', 'LP7786-9', 'subsumed-by'], ['LP7786-9', 'LP7786-9', 'equivalent'],
      ['LP14082-9', '6298-4', 'not-subsumed'], ['LP15098-4', 'LP386601-1', 'subsumes']]) {
      const res = await request(app).get(`/tx/r5/CodeSystem/$subsumes?system=${L}&codeA=${a}&codeB=${b}`);
      expect(res.body.parameter).toEqual([{ name: 'outcome', valueCode: outcome }]);
    }
  });

  test('ancestorsOf (#388) for every code of the fixture', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    const p2 = await v2.build(new OperationContext('en', tx.i18n), []);
    const codes = v2.store.db.prepare('SELECT code FROM concept ORDER BY id').pluck().all();
    let withAncestors = 0;
    for (const code of codes) {
      const a2 = await p2.ancestorsOf(code);
      expect([code, a2 instanceof Set]).toEqual([code, true]);
      if (a2.size) withAncestors++;
    }
    expect(withAncestors).toBeGreaterThan(10);
    expect((await p2.ancestorsOf('6298-4')).has('LP7786-9')).toBe(true);
    expect(await p2.ancestorsOf('nope')).toBeNull();
  });

  test('ancestorsOf agrees with subsumesTest (CodeSystemProvider.ancestorsOf)', async () => {
    const { OperationContext } = require('../../tx/operation-context');
    const p2 = await v2.build(new OperationContext('en', tx.i18n), []);
    // the parts with children, and terms under them
    const parts = v2.store.db.prepare('SELECT c.code FROM concept c JOIN ix_set s ON s.value = c.id AND s.kind = 4 ORDER BY c.id LIMIT 40').pluck().all();
    const terms = ['6298-4', '595-9', 'LP386601-1', 'LP14082-9', 'LP15098-4', 'LA6576-8'];
    for (const b of [...parts, ...terms]) {
      const anc = await p2.ancestorsOf(b);
      for (const a of [...parts, ...terms]) {
        if (a !== b) expect([a, b, anc.has(a)]).toEqual([a, b, (await p2.subsumesTest(a, b)) === 'subsumes']);
      }
    }
  });
});

// ---- the provider filter API (the path an include takes in a multi-system compose) ---------

describe('LOINC v2 provider filter API', () => {
  const { OperationContext } = require('../../tx/operation-context');
  let p2;
  beforeAll(async () => {
    p2 = await v2.build(new OperationContext('en', tx.i18n), []);
  });

  test('a prefetched list: status and designations as without it, from three statements whatever the length', async () => {
    const { Designations } = require('../../tx/library/designations');
    const codes = ['10332-5', '100041-3', '22760-3', '62580-6', '10550-2', 'LP14355-9', 'LA6576-8', 'nope'];
    const op = new OperationContext('en', tx.i18n);
    const t = countingTracer();
    op.tracer = t;
    const p = await v2.build(op, []);
    const p0 = await v2.build(new OperationContext('en', tx.i18n), []);
    const h = await p.prefetchCodes(codes, true);
    const after = t.stats.statements;
    expect(after).toBe(3); // codes with rows, STATUS, designations (RELATEDNAMES2 left out)
    for (const code of codes) {
      const a = await p.locate(code, h);
      const b = await p0.locate(code);
      expect(!!a.context).toBe(!!b.context);
      if (!a.context) continue;
      expect(await p.getStatus(a.context)).toBe(await p0.getStatus(b.context));
      const da = new Designations(op.i18n.languageDefinitions);
      const db = new Designations(op.i18n.languageDefinitions);
      await p.designations(a.context, da, true);
      await p0.designations(b.context, db, true);
      const flat = (ds) => ds.designations.map((d) => [d.language && d.language.code, d.use && d.use.code, d.value]).sort();
      expect(flat(da)).toEqual(flat(db));
    }
    expect(t.stats.statements).toBe(after);
    // $lookup still reports RELATEDNAMES2 for a prefetched concept
    const params = [];
    await p.extendLookup((await p.locate('10332-5', h)).context, ['RELATEDNAMES2'], params);
    expect(params.some((x) => x.part.some((q) => q.name === 'code' && q.valueCode === 'RELATEDNAMES2'))).toBe(true);
  });

  test('$lookup works a concept\'s values out a chunk at a time, with the request\'s pauses, to the same answer', async () => {
    // LOINC's LP248770-2 has 31,000 children: its $lookup held tx.fhir.org's event loop for up to 4 s
    const { settings } = require('../../tx/sqlite-v2/settings');
    const lookup = async (code, props, chunk) => {
      const saved = settings.lookupChunk;
      settings.lookupChunk = chunk;
      try {
        const op = new OperationContext('en', tx.i18n);
        const pauses = jest.spyOn(op, 'checkAndYield');
        const p = await v2.build(op, []);
        const params = [];
        await p.extendLookup((await p.locate(code)).context, props, params);
        return { params, pauses: pauses.mock.calls.length };
      } finally {
        settings.lookupChunk = saved;
      }
    };
    // the fixture's concept with the most children (links to it from its children: reported as child)
    const db = new Database(path.join(dir, 'v2.db'), { readonly: true });
    let code;
    try {
      code = db.prepare("SELECT c.code FROM main.link l JOIN main.concept c ON c.id = l.target_id JOIN main.property p ON p.id = l.property_id WHERE l.active = 1 AND p.code = 'parent' GROUP BY l.target_id ORDER BY COUNT(*) DESC, c.code LIMIT 1").pluck().get();
    } finally {
      db.close();
    }
    const best = { code, n: (await lookup(code, [], 2000)).params.length };
    expect(best.n).toBeGreaterThan(4); // several chunks of 2
    for (const props of [[], ['*'], ['child', 'parent']]) {
      const whole = await lookup(best.code, props, 2000);
      const chunked = await lookup(best.code, props, 2);
      expect(chunked.params).toEqual(whole.params);
      // a pause at least every other value read, sorted and emitted
      expect(chunked.pauses).toBeGreaterThan(whole.pauses + chunked.params.length / 2);
    }
    // and expansions (the sync form) say the same as before
    const { collectPropertyValues } = require('../../tx/sqlite-v2/properties');
    const c = (await p2.locate(best.code)).context;
    const saved = settings.lookupChunk;
    settings.lookupChunk = 2;
    try {
      const chunked = collectPropertyValues(p2, await p2._ensure(c), ['*'], true).map((v) => v.name + '=' + v.text);
      settings.lookupChunk = 2000;
      const whole = collectPropertyValues(p2, await p2._ensure(c), ['*'], true).map((v) => v.name + '=' + v.text);
      expect(chunked).toEqual(whole);
    } finally {
      settings.lookupChunk = saved;
    }
  });

  async function run(p, prop, opr, value) {
    const prep = await p.getPrepContext(true);
    await p.filter(prep, true, prop, opr, value);
    const [set] = await p.executeFilters(prep);
    const out = [];
    while (await p.filterMore(prep, set)) out.push(await p.code(await p.filterConcept(prep, set)));
    return { out, size: await p.filterSize(prep, set), prep, set };
  }

  test.each([
    ['COMPONENT', '=', 'LP14082-9'], ['CLASS', '=', 'CHEM'], ['SCALE_TYP', '=', 'LP7753-9'], ['STATUS', '=', 'DEPRECATED'],
    ['parent', '=', 'LP31398-8'], ['ancestor', 'in', 'LP7786-9,LP14082-9'], ['concept', 'is-a', 'LP7786-9'],
    ['answers-for', '=', '100041-3'], ['LIST', '=', 'LL6136-7'], ['copyright', '=', '3rdParty'], ['ORDER_OBS', '=', 'Observation'],
    ['COMPONENT', 'regex', '.*Potassium.*'],
  ])('%s %s %s: the same codes as $expand; locate and check agree', async (prop, opr, value) => {
    expect(await p2.doesFilter(prop, opr, value)).toBe(true);
    const a = await run(p2, prop, opr, value);
    expect(sorted(a.out)).toEqual(sorted(codes(await expand({ valueSet: filterVs([prop, opr, value]), count: 1000 }))));
    expect(a.size).toBe(a.out.length);
    if (a.out.length) {
      const located = await p2.filterLocate(a.prep, a.set, a.out[0]);
      expect(await p2.code(located)).toBe(a.out[0]);
    }
    const outside = (await p2.locate('LP432695-7')).context;
    expect(!!(await p2.filterCheck(a.prep, a.set, outside))).toBe(a.out.includes('LP432695-7'));
  });

  test('iterator(null) follows the stored walk order', async () => {
    const firstN = async (prov, n) => {
      const it = await prov.iterator(null);
      const out = [];
      for (let i = 0; i < n; i++) {
        const c = await prov.nextContext(it);
        if (!c) break;
        out.push(await prov.code(c));
      }
      return out;
    };
    const code = new Map(v2.store.db.prepare('SELECT id, code FROM concept').raw().all());
    expect(await firstN(p2, 10)).toEqual([...v2.engine._order.walk].slice(0, 10).map((id) => code.get(id)));
  });
});
