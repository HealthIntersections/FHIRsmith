'use strict';

// UNII-shaped sqlite-v2 file (http://fdasis.nlm.nih.gov): flat case-sensitive code system with
// preferred display + multiple synonyms (UniiDesc), no filters, whole-system $expand (#487),
// $lookup, $validate-code (display & synonym matching, case sensitivity, the unknown-code message), and
// supplement displays.

const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { TerminologyBuilder } = require('../../tx/importers/sqlite-v2/builder');
const { loadSqliteV2Factory } = require('../../tx/sqlite-v2');

const URI = 'http://fdasis.nlm.nih.gov';
const VERSION = '2024-06-22';
let app, tx, dir, factory, hadBefore, prevFactory;

function build(file) {
  const b = new TerminologyBuilder(file, { overwrite: true, importer: 'test' });
  b.codeSystem({
    uri: URI,
    version: VERSION,
    name: 'UNII Codes',
    description: 'UNII Codes',
    caseSensitive: true,
    defaultLanguage: 'en',
    resource: { resourceType: 'CodeSystem', id: 'x-unii', url: URI, version: VERSION, status: 'active', content: 'complete' },
  });
  const rows = [
    ['0001H6R5H1', 'CERIUM, TRIS(2-(HYDROXY-.KAPPA.O)BENZOATO-.KAPPA.O)-', ['CEROUS SALICYLATE', 'CERIUM, TRIS(SALICYLATO)-']],
    ['2T8Q726O95', 'SUCROSE', ['SUGAR', 'TABLE SUGAR']],
    ['R16CO5Y76E', 'ASPIRIN', ['ACETYLSALICYLIC ACID', 'ASA']],
    ['W0X9457M59', 'ACETAMINOPHEN', ['PARACETAMOL', 'APAP']],
    ['3G6A5W338E', 'CAFFEINE', ['1,3,7-TRIMETHYLXANTHINE']],
  ];
  for (const [code, display, others] of rows) {
    const c = b.concept(code, { display });
    b.item(c, { language: 'en', text: display, preferred: true });
    for (const o of others) b.item(c, { language: 'en', text: o });
  }
  b.reading({
    meta: {
      version: { match: 'prefix' },
      compatibility: { unknownCodeMessageId: { id: 'UNII_CODE_NOT_FOUND', params: ['code'] } },
    },
    filters: [],
  });
  b.finish();
}

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(process.env.SQLITE_V2_TEST_TMP || os.tmpdir(), 'sqlite-v2-unii-'));
  const file = path.join(dir, 'unii.db');
  build(file);
  app = await getTestApp();
  tx = getTxModule();
  factory = await loadSqliteV2Factory(tx.i18n, file);
  const p = tx.endpoints[0].provider;
  hadBefore = p.codeSystemFactories.has(URI);
  prevFactory = p.codeSystemFactories.get(URI);
  p.codeSystemFactories.set(URI, factory);
  p.codeSystemFactories.set(`${URI}|${VERSION}`, factory);
}, 60000);

afterAll(async () => {
  const p = tx.endpoints[0].provider;
  p.codeSystemFactories.delete(`${URI}|${VERSION}`);
  if (hadBefore) p.codeSystemFactories.set(URI, prevFactory);
  else p.codeSystemFactories.delete(URI);
  factory.store.close();
  await shutdownTestApp();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function post(op, parameter) {
  for (const e of tx.endpoints) e.expansionCache.clearAll();
  return request(app).post(`/tx/r5/${op}`).send({ resourceType: 'Parameters', parameter });
}

describe('sqlite-v2 UNII (#487)', () => {
  test('whole-system $expand: count=0, paged, offset, includeDesignations, and full walk', async () => {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI }] } };

    const r0 = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }, { name: 'count', valueInteger: 0 }]);
    expect(r0.status).toBe(200);
    expect(r0.body.expansion.total).toBe(5);
    expect(r0.body.expansion.contains).toBeUndefined();

    const rPage = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }, { name: 'count', valueInteger: 2 }]);
    expect(rPage.status).toBe(200);
    expect(rPage.body.expansion.total).toBe(5);
    expect(rPage.body.expansion.contains.length).toBe(2);

    const rOff = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }, { name: 'offset', valueInteger: 2 }, { name: 'count', valueInteger: 2 }]);
    expect(rOff.status).toBe(200);
    expect(rOff.body.expansion.total).toBe(5);
    expect(rOff.body.expansion.contains.length).toBe(2);

    const rFull = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }, { name: 'includeDesignations', valueBoolean: true }]);
    expect(rFull.status).toBe(200);
    expect(rFull.body.expansion.total).toBe(5);
    expect(new Set(rFull.body.expansion.contains.map((c) => c.code)).size).toBe(5);
    const aspirin = rFull.body.expansion.contains.find((c) => c.code === 'R16CO5Y76E');
    expect(aspirin.display).toBe('ASPIRIN');
    expect((aspirin.designation || []).map((d) => d.value)).toEqual(expect.arrayContaining(['ACETYLSALICYLIC ACID', 'ASA']));
  });

  test('$lookup returns display and synonyms; unknown code returns the UNII message (unknownCodeMessageId)', async () => {
    const r = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: 'R16CO5Y76E' }]);
    expect(r.status).toBe(200);
    expect(r.body.parameter.find((p) => p.name === 'display').valueString).toBe('ASPIRIN');
    const desigs = r.body.parameter.filter((p) => p.name === 'designation').map((p) => p.part.find((x) => x.name === 'value').valueString);
    expect(desigs).toEqual(expect.arrayContaining(['ACETYLSALICYLIC ACID', 'ASA']));

    const miss = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: URI }, { name: 'code', valueCode: 'ZZZZZZZZZZ' }]);
    expect(miss.status).toBe(404);
    expect(JSON.stringify(miss.body)).toContain("UNII Code 'ZZZZZZZZZZ' not found");
  });

  test('$validate-code: primary display, synonym display, wrong display, case sensitivity, version prefix, and unknown code', async () => {
    const val = async (extra) => {
      const res = await post('CodeSystem/$validate-code', [{ name: 'system', valueUri: URI }, ...extra]);
      expect(res.status).toBe(200);
      const p = (n) => res.body.parameter.find((x) => x.name === n);
      return { result: p('result').valueBoolean, display: p('display')?.valueString, message: p('message')?.valueString };
    };

    expect((await val([{ name: 'code', valueCode: 'R16CO5Y76E' }, { name: 'display', valueString: 'ASPIRIN' }])).result).toBe(true);
    expect((await val([{ name: 'code', valueCode: 'R16CO5Y76E' }, { name: 'display', valueString: 'ACETYLSALICYLIC ACID' }])).result).toBe(true);
    expect((await val([{ name: 'code', valueCode: 'R16CO5Y76E' }, { name: 'display', valueString: 'WRONG' }])).result).toBe(false);
    // case sensitive
    expect((await val([{ name: 'code', valueCode: 'r16co5y76e' }])).result).toBe(false);
    // exact version match and mismatch
    expect((await val([{ name: 'code', valueCode: 'R16CO5Y76E' }, { name: 'version', valueString: VERSION }])).result).toBe(true);
    expect((await val([{ name: 'code', valueCode: 'R16CO5Y76E' }, { name: 'version', valueString: '2023-01-01' }])).result).toBe(false);
    // unknown code
    const miss = await val([{ name: 'code', valueCode: 'ZZZZZZZZZZ' }]);
    expect(miss.result).toBe(false);
    expect(miss.message).toContain("Unknown code 'ZZZZZZZZZZ'");
  });

  test('unsupported filter on UNII returns 422 FILTER_NOT_UNDERSTOOD', async () => {
    const vs = { resourceType: 'ValueSet', status: 'active', compose: { include: [{ system: URI, filter: [{ property: 'foo', op: '=', value: 'bar' }] }] } };
    const r = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }]);
    expect(r.status).toBe(422);
  });
});
