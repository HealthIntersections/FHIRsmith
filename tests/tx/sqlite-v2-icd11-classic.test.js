'use strict';

// Classic ICD-11 db -> terminology files (import-icd11-v2-classic.module.js). A tiny classic db is
// built by main's importer (import-icd11.js), crawling a fake ICD-API that serves a handful of native
// entity documents in two languages: an MMS with a chapter, a block, categories with a residual,
// postcoordination axes and an extension chapter; a Foundation where one entity has two parents. Each
// system is converted, then the same requests are answered by the classic provider (cs-icd11.js) on
// the classic db and by the sqlite-v2 provider on the converted file, and compared.

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { Icd11Importer } = require('../../tx/importers/import-icd11');
const { ICD11ServicesFactory } = require('../../tx/cs/cs-icd11');
const { importIcd11V2FromClassic } = require('../../tx/importers/import-icd11-v2-classic.module');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');
const { tmpDir } = require('../helpers/sqlite-v2-test-helpers');

const WHO = 'http://id.who.int';
const RELEASE = '2026-01';
const MMS = `${WHO}/icd/release/11/mms`;
const FOUNDATION = `${WHO}/icd/entity`;
const SCHEMA = `${WHO}/icd/schema`;
const MMS_V = `${WHO}/icd/release/11/${RELEASE}/mms`;

const t = (en, es) => ({ en, es });
// the MMS: [id, parent, {code, classKind, title, ...}], in the order the API lists children
const MMS_DOCS = [
  ['1435254666', null, { code: '01', classKind: 'chapter', title: t('Certain infectious diseases', 'Ciertas enfermedades infecciosas') }],
  ['588616678', '1435254666', { classKind: 'block', title: t('Intestinal infections', 'Infecciones intestinales'), blockId: 'BlockL1-1A0', codeRange: '1A00-1A09' }],
  ['257068234', '588616678', { code: '1A00', classKind: 'category', title: t('Cholera', 'Cólera'),
    definition: t('An acute intestinal infection ', 'Una infección intestinal aguda'), fullySpecifiedName: t('Intestinal infection due to Vibrio cholerae', null),
    indexTerm: t(['Cholera', 'asiatic cholera'], ['Cólera', 'cólera asiático']), inclusion: t(['cholera syndrome'], ['síndrome de cólera']),
    source: `${FOUNDATION}/257068234`,
    scales: [['hasSeverity', 'false', 'NotAllowed', ['3000000001']], ['associatedWith', 'true', 'AllowAlways', ['3000000004', '1000000009']]] }],
  ['1000000002', '588616678', { code: '1A01', classKind: 'category', title: t('Typhoid fever', 'Fiebre tifoidea'), source: `${FOUNDATION}/1000000002` }],
  ['257068234/other', '257068234', { code: '1A0Y', classKind: 'category', title: t('Other cholera', 'Otro cólera') }],
  ['1000000009', '588616678', { code: '1A02', classKind: 'category', title: t('Shigellosis', 'Shigelosis') }],
  ['1000000010', '1435254666', { classKind: 'window', title: t('A window', 'Una ventana') }],
  ['2000000000', null, { code: 'X', classKind: 'chapter', title: t('Extension codes', 'Códigos de extensión') }],
  ['3000000001', '2000000000', { code: 'XS25', classKind: 'category', title: t('Severity', 'Gravedad') }],
  ['3000000003', '3000000001', { code: 'XS0T', classKind: 'category', title: t('Severe', 'Grave') }],
  ['3000000002', '3000000001', { code: 'XS5W', classKind: 'category', title: t('Mild', 'Leve') }],
  ['3000000004', '2000000000', { code: 'XA01', classKind: 'category', title: t('Arm', null) }],
];
// the Foundation: [id, parents, title]; 4000000001 and 4000000003 have two parents
const FOUNDATION_DOCS = [
  ['1435254666', [], t('Certain infectious diseases', 'Ciertas enfermedades infecciosas')],
  ['257068234', ['1435254666'], t('Cholera', 'Cólera')],
  ['1000000002', ['1435254666'], t('Typhoid fever', 'Fiebre tifoidea')],
  ['4000000001', ['1000000002', '257068234'], t('Typhoid cholera', null)],
  ['4000000002', ['257068234'], t('Asiatic cholera', 'Cólera asiático')],
  ['4000000003', ['4000000002', '1435254666'], t('Asiatic cholera of a kind', null)],
];

/** the fake ICD-API: native entity documents by uri and language */
function fakeApi() {
  const docs = new Map();
  const put = (uri, lang, body) => docs.set(`${lang}|${uri}`, body);
  const label = (v, lang) => (v == null ? undefined : { '@language': lang, '@value': v });
  for (const lang of ['en', 'es']) {
    put(FOUNDATION, lang, { '@id': FOUNDATION, releaseId: RELEASE, availableLanguages: ['en', 'es'], title: label(lang === 'en' ? 'WHO Family of International Classifications Foundation' : 'Fundación', lang),
      child: FOUNDATION_DOCS.filter((d) => !d[1].length).map((d) => `${FOUNDATION}/${d[0]}`) });
    put(MMS_V, lang, { '@id': MMS_V, releaseId: RELEASE, title: label(lang === 'en' ? 'ICD-11 for Mortality and Morbidity Statistics' : 'CIE-11 para estadísticas de mortalidad y morbilidad', lang),
      child: MMS_DOCS.filter((d) => !d[1]).map((d) => `${MMS_V}/${d[0]}`) });
    for (const [id, parent, d] of MMS_DOCS) {
      const uri = `${MMS_V}/${id}`;
      const text = (v) => (v && v[lang] != null ? v[lang] : null);
      put(uri, lang, {
        '@id': uri, code: d.code ?? '', classKind: d.classKind, title: label(text(d.title) ?? d.title.en, lang),
        definition: label(text(d.definition), lang), fullySpecifiedName: label(text(d.fullySpecifiedName), lang),
        indexTerm: (text(d.indexTerm) || []).map((x) => ({ label: label(x, lang) })), inclusion: (text(d.inclusion) || []).map((x) => ({ label: label(x, lang) })),
        parent: [parent ? `${MMS_V}/${parent}` : MMS_V], child: MMS_DOCS.filter((x) => x[1] === id).map((x) => `${MMS_V}/${x[0]}`),
        blockId: d.blockId, codeRange: d.codeRange, source: d.source, browserUrl: `https://icd.who.int/browse/${RELEASE}/mms/${lang}#${id}`,
        postcoordinationScale: (d.scales || []).map(([axis, required, multiple, roots]) => ({ '@id': `${uri}/postcoordinationScale/${axis}`,
          axisName: `${SCHEMA}/${axis}`, requiredPostcoordination: required, allowMultipleValues: multiple, scaleEntity: roots.map((r) => `${MMS_V}/${r}`) })),
      });
    }
    for (const [id, parents, title] of FOUNDATION_DOCS) {
      const uri = `${FOUNDATION}/${id}`;
      put(uri, lang, { '@id': uri, title: label(title[lang] ?? title.en, lang), parent: parents.length ? parents.map((p) => `${FOUNDATION}/${p}`) : [FOUNDATION],
        child: FOUNDATION_DOCS.filter((x) => x[1].includes(id)).map((x) => `${FOUNDATION}/${x[0]}`), browserUrl: `https://icd.who.int/browse/${RELEASE}/foundation/${lang}#${id}` });
    }
  }
  const descendants = (uri, lang, out = []) => {
    for (const c of (docs.get(`${lang}|${uri}`) || {}).child || []) if (!out.includes(c)) { out.push(c); descendants(c, lang, out); }
    return out;
  };
  return async (uri, lang, include) => {
    const body = docs.get(`${lang}|${uri}`);
    if (!body) return { ok: false, status: 404, error: `no ${uri}` };
    return { ok: true, status: 200, body: include === 'descendant' ? { ...body, descendant: descendants(uri, lang) } : body };
  };
}

/** the classic db, by main's importer over the fake API */
async function buildClassic(file) {
  const imp = new Icd11Importer({ native: WHO, dest: file, systems: 'mms,foundation', languages: 'en,es', release: RELEASE, concurrency: 1,
    batch: 200, progress: 1000, retries: 0, timeout: 1000, fhirSample: 0, overwrite: true });
  imp.log = () => {};
  imp.warn = () => {};
  imp.getEntity = fakeApi();
  await imp.run();
}

let app, tx, dir, classicDb;
const saved = new Map();

beforeAll(async () => {
  dir = tmpDir('sqlite-v2-icd11-classic-');
  classicDb = path.join(dir, 'icd11-classic.db');
  await buildClassic(classicDb);
  app = await getTestApp();
  tx = getTxModule();
  const p = tx.endpoints[0].provider;
  for (const uri of [MMS, FOUNDATION]) for (const k of [uri, `${uri}|${RELEASE}`]) saved.set(k, p.codeSystemFactories.get(k));
}, 120000);

afterAll(async () => {
  const p = tx.endpoints[0].provider;
  for (const [k, f] of saved) { if (f) p.codeSystemFactories.set(k, f); else p.codeSystemFactories.delete(k); }
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

function serve(uri, factory) {
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.set(uri, factory);
  p.codeSystemFactories.set(`${uri}|${RELEASE}`, factory);
  for (const e of tx.endpoints) e.expansionCache.clearAll();
}

async function post(op, parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  const res = await request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
  return { status: res.status, body: res.body };
}

/** an answer without what differs by provider instance: expansion ids, timestamps, the provider's version tags */
function normal(r) {
  const b = JSON.parse(JSON.stringify(r.body));
  if (b.expansion) { delete b.expansion.identifier; delete b.expansion.timestamp; delete b.id; }
  return { status: r.status, body: b };
}

/** the answers of each request, by the classic provider and by the converted file */
async function both(system, convert, requests) {
  const classic = new ICD11ServicesFactory(tx.i18n, classicDb, system === MMS ? 'mms' : 'foundation');
  await classic.load();
  serve(system, classic);
  const a = [];
  for (const [op, params] of requests) a.push(normal(await post(op, params)));
  await classic.close();
  const v2 = await loadSqliteV2Factory(tx.i18n, convert);
  serve(system, v2);
  const b = [];
  for (const [op, params] of requests) b.push(normal(await post(op, params)));
  v2.store.close();
  return { classic: a, v2: b };
}


const lk = (system, code, extra = []) => ['CodeSystem/$lookup', [{ name: 'system', valueUri: system }, { name: 'code', valueCode: code }, ...extra]];
const vc = (system, code, extra = []) => ['CodeSystem/$validate-code', [{ name: 'url', valueUri: system }, { name: 'code', valueCode: code }, ...extra]];
const vs = (system, include) => ({ resourceType: 'ValueSet', status: 'active', compose: { include: [{ system, ...include }] } });
const ex = (system, include, extra = []) => ['ValueSet/$expand', [{ name: 'valueSet', resource: vs(system, include) }, ...extra]];
const vvc = (system, include, code) => ['ValueSet/$validate-code', [{ name: 'valueSet', resource: vs(system, include) }, { name: 'system', valueUri: system }, { name: 'code', valueCode: code }]];
const isA = (value) => ({ filter: [{ property: 'concept', op: 'is-a', value }] });

const param = (body, n) => (body.parameter || []).find((x) => x.name === n) || {};
const codes = (r) => (r.body.expansion.contains || []).flatMap((c) => [c.code, ...(c.contains ? codes({ body: { expansion: c } }) : [])]);

describe('MMS', () => {
  const requests = [
    lk(MMS, '257068234'), lk(MMS, '1A00', [{ name: 'property', valueCode: '*' }]), lk(MMS, '588616678'),
    lk(MMS, '257068234', [{ name: 'displayLanguage', valueCode: 'es' }]),
    lk(MMS, '257068234', [{ name: 'post-coordination-metadata', valueBoolean: true }]),
    lk(MMS, '257068234&3000000002&3000000004'), lk(MMS, '1435254666', [{ name: 'property', valueCode: 'child' }]),
    vc(MMS, '257068234'), vc(MMS, '1A00'), vc(MMS, 'ZZ99'), vc(MMS, '588616678'), vc(MMS, '1A00', [{ name: 'display', valueString: 'Nope' }]),
    vc(MMS, '1A00&XS5W&XA01'),
    ex(MMS, isA('588616678')), ex(MMS, isA('XS25')), ex(MMS, {}),
    ex(MMS, { filter: [{ property: 'concept', op: 'descendent-of', value: '1435254666' }] }, [{ name: 'property', valueString: '*' }]),
    ex(MMS, {}, [{ name: 'filter', valueString: 'cholera' }]), ex(MMS, isA('ZZ99')),
    vvc(MMS, isA('588616678'), '3000000002'), vvc(MMS, isA('588616678'), '1A01'),
    ['CodeSystem/$subsumes', [{ name: 'system', valueUri: MMS }, { name: 'codeA', valueCode: '588616678' }, { name: 'codeB', valueCode: '1A0Y' }]],
  ];
  let file, summary, answers;

  beforeAll(async () => {
    file = path.join(dir, 'icd11-mms.db');
    summary = await importIcd11V2FromClassic({ source: classicDb, dest: file, system: 'mms', overwrite: true, log: () => {} });
    answers = await both(MMS, file, requests);
  }, 120000);

  test('every concept, with its short code as an alias, axes and roots, the source map', () => {
    expect(summary.concepts).toBe(MMS_DOCS.length);
    expect(summary.importer).toMatchObject({ aliases: 10, axes: 2, axisRoots: 3, unboundRoots: 0, maps: 2, mapsUnresolved: 0, parentLinks: 10 });
  });

  test('the answers are the classic provider\'s', () => {
    // not vacuous: the requests are answered
    const [lookup, , , es] = answers.classic;
    expect(param(lookup.body, 'display').valueString).toBe('Cholera');
    expect(param(es.body, 'display').valueString).toBe('Cólera');
    expect(codes(answers.classic[13])).toEqual(['588616678', '257068234', '257068234/other', '1000000002', '1000000009']);
    expect(param(answers.classic[9].body, 'result').valueBoolean).toBe(false);
    expect(param(answers.classic[12].body, 'result').valueBoolean).toBe(true);
    for (let i = 0; i < requests.length; i++) expect([i, answers.v2[i]]).toEqual([i, answers.classic[i]]);
  });
});

describe('Foundation', () => {
  const F = (id) => `${FOUNDATION}/${id}`;
  const requests = [lk(FOUNDATION, F('4000000001')), lk(FOUNDATION, F('4000000003')), lk(FOUNDATION, F('257068234'), [{ name: 'property', valueCode: '*' }]), vc(FOUNDATION, F('257068234')),
    vc(FOUNDATION, '1A00'), ex(FOUNDATION, isA(F('1435254666'))), ex(FOUNDATION, {}), ex(FOUNDATION, {}, [{ name: 'filter', valueString: 'cholera' }]),
    lk(FOUNDATION, F('1435254666'), [{ name: 'property', valueCode: 'child' }]),
    ['CodeSystem/$validate-code', [{ name: 'coding', valueCoding: { system: FOUNDATION, code: F('257068234'),
      extension: [{ url: `${SCHEMA}/extension/classificationCode`, valueCode: '1A00' }] } }]]];
  let file, answers;

  beforeAll(async () => {
    file = path.join(dir, 'icd11-foundation.db');
    await importIcd11V2FromClassic({ source: classicDb, dest: file, system: 'foundation', overwrite: true, log: () => {} });
    answers = await both(FOUNDATION, file, requests);
  }, 120000);

  // the Foundation is a polyhierarchy: v2 lists its expansions flat, where the classic provider
  // nested each entity under one of its parents; the same rows otherwise (compared by code, as
  // nesting groups children under their parent)
  const flat = (list) => (list || []).flatMap(({ contains, ...c }) => [c, ...flat(contains)]).sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
  const unnested = (r) => (r.body && r.body.expansion ? { ...r, body: { ...r.body, expansion: { ...r.body.expansion, contains: flat(r.body.expansion.contains) } } } : r);

  test('the answers are the classic provider\'s: two parents, the whole system in the classic walk (flat)', () => {
    const parents = (r) => r.body.parameter.filter((p) => p.name === 'property' && p.part[0].valueCode === 'parent').map((p) => p.part[1].valueCode);
    expect(parents(answers.classic[0])).toEqual([F('1000000002'), F('257068234')]);
    expect(parents(answers.classic[1])).toEqual([F('4000000002'), F('1435254666')]);
    expect(codes(answers.classic[6])).toEqual(['1435254666', '257068234', '4000000002', '4000000003', '4000000001', '1000000002'].map(F));
    expect(codes(answers.v2[6])).toEqual(codes(answers.classic[6]));
    expect(JSON.stringify(answers.classic[9].body)).toMatch(/ICD11_CLASSIFICATION_CODE_SYSTEM/);
    for (const i of [5, 6, 7]) expect((answers.v2[i].body.expansion.contains || []).some((c) => c.contains)).toBe(false);
    for (let i = 0; i < requests.length; i++) expect([i, unnested(answers.v2[i])]).toEqual([i, unnested(answers.classic[i])]);
  });
});

test('a version other than the classic db\'s, or a system it does not have, is refused', async () => {
  const dest = path.join(dir, 'x.db');
  await expect(importIcd11V2FromClassic({ source: classicDb, dest, system: 'mms', version: '2025-01', overwrite: true, log: () => {} }))
    .rejects.toThrow(/classic db says 2026-01/);
  await expect(importIcd11V2FromClassic({ source: classicDb, dest, system: 'icf', overwrite: true, log: () => {} }))
    .rejects.toThrow(/no 'icf' code system/);
});
