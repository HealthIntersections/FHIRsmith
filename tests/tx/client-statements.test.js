/**
 * Statements a code system provider asks to be made to the client (CodeSystemProvider.clientStatement:
 * licence notices for SNOMED CT and CPT): collected on the operation, sent in X-Copyright-Statement
 * headers, and put at the foot of a page (tx/library/client-statements.js).
 *
 * A provider makes its statement when it hands out a concept (CodeSystemProvider._noteContent), not
 * when it is only consulted. Over HTTP: SNOMED CT, the test edition (tx/data/snomed).
 */
const fs = require('fs');
const request = require('supertest');
const { getTestApp, getTxModule, shutdownTestApp } = require('./setup');
const { OperationContext } = require('../../tx/operation-context');
const { TestUtilities } = require('../test-utilities');
const { CodeSystemProvider } = require('../../tx/cs/cs-api');
const { SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
const { ExpandWorker } = require('../../tx/workers/expand');
const { tmpDir, importSnomedTestEdition } = require('../helpers/sqlite-v2-test-helpers');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { parseConfig } = require('../../library/utils/config-reader');
const { headerValue, setStatementHeaders, statementsHtml, SNOMED_CT_STATEMENT, CPT_STATEMENT, HEADER_NAME } = require('../../tx/library/client-statements');

describe('client statements: encoding', () => {
  test('a header value is printable ASCII, and decodes to the statement', () => {
    const s = 'Content © 2002+ SNOMED International, 100% licensed\nsee: https://snomed.org';
    const v = headerValue(s);
    expect(v).toMatch(/^[\x20-\x7e]*$/);
    expect(v).not.toContain(',');
    expect(decodeURIComponent(v)).toBe(s.replace('\n', ' '));
    expect(decodeURIComponent(headerValue(SNOMED_CT_STATEMENT))).toBe(SNOMED_CT_STATEMENT);
    expect(decodeURIComponent(headerValue(CPT_STATEMENT))).toBe(CPT_STATEMENT);
  });

  test('a lone surrogate (a statement passed on from another server) is a replacement character, not an error', () => {
    const v = headerValue('SNOMED \ud800 CT \udfff');
    expect(v).toMatch(/^[\x20-\x7e]*$/);
    expect(decodeURIComponent(v)).toBe('SNOMED \ufffd CT \ufffd');
  });

  test('the configuration template lets other sites\' scripts read the header', async () => {
    const config = parseConfig(fs.readFileSync(path.join(__dirname, '..', '..', 'config-template.json'), 'utf8'));
    const app = express();
    app.use(cors(config.server.cors));
    app.get('/x', (req, res) => {
      setStatementHeaders(res, [SNOMED_CT_STATEMENT]);
      res.json({});
    });
    const r = await request(app).get('/x').set('Origin', 'https://other.example');
    expect(r.headers['access-control-expose-headers']).toContain(HEADER_NAME);
    expect(decodeURIComponent(r.headers[HEADER_NAME.toLowerCase()])).toBe(SNOMED_CT_STATEMENT);
  });

  test('statements on a page are escaped; none, no html', () => {
    expect(statementsHtml([])).toBe('');
    const html = statementsHtml(['a <b> & c', 'second']);
    expect(html).toContain('a &lt;b&gt; &amp; c');
    expect(html).toContain('<span style="font-size: smaller">second</span></div>');
    expect(html.split('class="copyright-statement"').length - 1).toBe(2);
  });
});

describe('client statements: the providers that make them', () => {
  test('SNOMED CT and CPT', () => {
    const { SnomedV2Provider, SnomedV2Factory } = require('../../tx/sqlite-v2/snomed');
    const { CptV2Provider, CptV2Factory } = require('../../tx/sqlite-v2/cpt');
    expect(SnomedV2Provider.prototype.clientStatement()).toBe(SNOMED_CT_STATEMENT);
    expect(CptV2Provider.prototype.clientStatement()).toBe(CPT_STATEMENT);
    // (and their factories, for the terminology browser, which shows the content without a provider)
    expect(SnomedV2Factory.prototype.clientStatement()).toBe(SNOMED_CT_STATEMENT);
    expect(CptV2Factory.prototype.clientStatement()).toBe(CPT_STATEMENT);
  });
});

describe('client statements: the operation context', () => {
  let i18n;
  beforeAll(async () => {
    i18n = await TestUtilities.loadTranslations(await TestUtilities.loadLanguageDefinitions());
  });

  test('each statement once, in order; shared with copies (a batch\'s entries)', () => {
    const op = new OperationContext('en', i18n);
    op.addClientStatement('one');
    op.addClientStatement(null);
    const entry = op.copy({ ownProviders: true });
    entry.addClientStatement('two');
    entry.addClientStatement('one');
    expect(op.clientStatements()).toEqual(['one', 'two']);
  });

  test('_noteContent makes the provider\'s statement, every time; none by default', async () => {
    const op = new OperationContext('en', i18n);
    const none = Object.assign(Object.create(CodeSystemProvider.prototype), { opContext: op });
    expect(none.clientStatement()).toBeNull();
    none._noteContent();
    expect(op.clientStatements()).toEqual([]);
    const licensed = Object.assign(Object.create(CodeSystemProvider.prototype), { opContext: op, clientStatement: () => 'licensed' });
    licensed._noteContent();
    // again, while part of the work is recorded: it is recorded too
    const { statements } = await op.recordClientStatements(async () => licensed._noteContent());
    expect(statements).toEqual(['licensed']);
    expect(op.clientStatements()).toEqual(['licensed']);
  });

  test('recordClientStatements has what was asked for while it ran, including what was asked for before', async () => {
    const op = new OperationContext('en', i18n);
    op.addClientStatement('before');
    const { result, statements } = await op.recordClientStatements(async () => {
      op.addClientStatement('during');
      op.addClientStatement('before');
      return 42;
    });
    op.addClientStatement('after');
    expect(result).toBe(42);
    expect(statements).toEqual(['during', 'before']);
    expect(op.clientStatements()).toEqual(['before', 'during', 'after']);
  });
});

const SCT = 'http://snomed.info/sct';
const LOCAL = 'http://example.org/fhir/CodeSystem/client-statements';
const LOCAL_CS = {
  resourceType: 'CodeSystem', url: LOCAL, version: '1.0.0', status: 'active', content: 'complete',
  concept: [{ code: 'a', display: 'Alpha' }, { code: 'b', display: 'Beta' }]
};
let n = 0;
const valueSet = (...include) => ({ resourceType: 'ValueSet', url: 'http://example.org/fhir/ValueSet/client-statements-' + (++n),
  version: '1', status: 'active', compose: { include } });
const statementsOf = (res) => (res.headers['x-copyright-statement'] || '').split(',').filter(Boolean).map(s => decodeURIComponent(s.trim()));

describe('client statements over HTTP (SNOMED CT)', () => {
  let app, tx, dir, factory, cache;
  beforeAll(async () => {
    app = await getTestApp();
    tx = getTxModule();
    dir = tmpDir('client-statements-');
    factory = new SnomedV2Factory(tx.i18n, await importSnomedTestEdition(dir));
    await factory.load();
    const p = tx.endpoints[0].provider;
    for (const key of [...p.codeSystemFactories.keys()]) if (key === SCT || key.startsWith(SCT + '|')) p.codeSystemFactories.delete(key);
    p.codeSystemFactories.set(SCT, factory);
    p.codeSystemFactories.set(SCT + '|' + factory.version(), factory);
    cache = tx.endpoints[0].expansionCache;
    cache.clearAll();
  }, 180000);
  afterAll(async () => {
    await shutdownTestApp();
    if (factory && factory.store) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    cache.forceCaching = false;
  });

  const post = (path, parameter, accept = 'application/fhir+json') => request(app).post('/tx/r5/' + path)
    .set('Content-Type', 'application/json').set('Accept', accept)
    .send({ resourceType: 'Parameters', parameter: [{ name: 'tx-resource', resource: LOCAL_CS }, ...parameter] });
  const sctIsA = { system: SCT, filter: [{ property: 'concept', op: 'is-a', value: '64572001' }] };

  test('$expand with SNOMED CT content: the statement, once', async () => {
    const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: valueSet(sctIsA) }]);
    expect(res.status).toBe(200);
    expect(res.body.expansion.contains.length).toBeGreaterThan(0);
    expect(statementsOf(res)).toEqual([SNOMED_CT_STATEMENT]);
  });

  test('$expand with no SNOMED CT content: none', async () => {
    const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: valueSet({ system: LOCAL }) }]);
    expect(res.status).toBe(200);
    expect(res.headers['x-copyright-statement']).toBeUndefined();
  });

  test('$validate-code of a SNOMED CT code: the statement', async () => {
    const res = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: SCT }, { name: 'code', valueCode: '40468003' }]);
    expect(res.status).toBe(200);
    expect(res.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
    expect(statementsOf(res)).toEqual([SNOMED_CT_STATEMENT]);
  });

  test('$lookup of a SNOMED CT code: the statement', async () => {
    const res = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: SCT }, { name: 'code', valueCode: '40468003' }]);
    expect(res.status).toBe(200);
    expect(statementsOf(res)).toEqual([SNOMED_CT_STATEMENT]);
  });

  test('$validate-code and $lookup of a post-coordinated SNOMED CT expression: the statement', async () => {
    const expression = '=== 40468003 + 64572001';
    const v = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: SCT }, { name: 'code', valueCode: expression }]);
    expect(v.status).toBe(200);
    expect(v.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
    expect(statementsOf(v)).toEqual([SNOMED_CT_STATEMENT]);
    const l = await post('CodeSystem/$lookup', [{ name: 'system', valueUri: SCT }, { name: 'code', valueCode: expression }]);
    expect(l.status).toBe(200);
    expect(statementsOf(l)).toEqual([SNOMED_CT_STATEMENT]);
  });

  test('SNOMED CT consulted for nothing: a code that isn\'t there, none', async () => {
    const res = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: SCT }, { name: 'code', valueCode: '999999999999' }]);
    expect(res.status).toBe(200);
    expect(res.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(false);
    expect(res.headers['x-copyright-statement']).toBeUndefined();
  });

  test('SNOMED CT consulted for nothing: a value set that includes it, validating a code from another code system, none', async () => {
    const vs = valueSet(sctIsA, { system: LOCAL });
    const res = await post('ValueSet/$validate-code', [{ name: 'valueSet', resource: vs },
      { name: 'coding', valueCoding: { system: LOCAL, code: 'a' } }]);
    expect(res.status).toBe(200);
    expect(res.body.parameter.find(p => p.name === 'result').valueBoolean).toBe(true);
    expect(res.headers['x-copyright-statement']).toBeUndefined();
  });

  test('an expansion answered from the expansion cache still has the statement', async () => {
    cache.forceCaching = true;
    const vs = valueSet(sctIsA);
    const first = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }]);
    expect(statementsOf(first)).toEqual([SNOMED_CT_STATEMENT]);
    const spy = jest.spyOn(ExpandWorker.prototype, 'performExpansion');
    const second = await post('ValueSet/$expand', [{ name: 'valueSet', resource: vs }]);
    expect(second.status).toBe(200);
    expect(spy).not.toHaveBeenCalled();
    expect(statementsOf(second)).toEqual([SNOMED_CT_STATEMENT]);
  });

  test('a code located again (the provider\'s byCode cache) makes the statement again, for a recording that started since', async () => {
    const op = new OperationContext('en', tx.i18n);
    const p = await factory.build(op, []);
    expect((await p.locate('40468003')).context).toBeTruthy();
    const again = await op.recordClientStatements(async () => p.locate('40468003'));
    expect(again.statements).toEqual([SNOMED_CT_STATEMENT]);
    // (a code that isn't there, located again: none)
    await p.locate('99999999');
    expect((await op.recordClientStatements(async () => p.locate('99999999'))).statements).toEqual([]);
    expect(op.clientStatements()).toEqual([SNOMED_CT_STATEMENT]);
  });

  test('#546: $translate over a SNOMED CT association map: the statement, from the map', async () => {
    // a relation (an association reference set) with an active record between two concepts
    const S = factory.store;
    const sql = 'SELECT subject_id FROM record WHERE relation_id = ? AND active = 1 AND target_id IS NOT NULL'
      + ' AND EXISTS (SELECT 1 FROM concept WHERE id = record.subject_id) AND EXISTS (SELECT 1 FROM concept WHERE id = record.target_id) LIMIT 1';
    const assoc = (factory.store.implicitMapsSpec.associations || []).find((a) => {
      const rel = S.relations.get(S.idOf(a.relation));
      return rel && S.db.prepare(sql).get(rel.id);
    });
    expect(assoc).toBeTruthy();
    const row = S.db.prepare(sql).get(S.relations.get(S.idOf(assoc.relation)).id);
    const code = S.conceptRows([row.subject_id]).get(row.subject_id).code;
    const op = new OperationContext('en', tx.i18n);
    const p = await factory.build(op, []);
    const cm = { vurl: `${SCT}?fhir_cm=${assoc.relation}`, jsonObj: { association: assoc } };
    const { result, statements } = await op.recordClientStatements(async () => p.getTranslations(cm, { system: SCT, code }, null, false));
    expect(result.length).toBeGreaterThan(0);
    expect(statements).toEqual([SNOMED_CT_STATEMENT]);
    // (none when it gives nothing: a code with no record)
    const none = await op.recordClientStatements(async () => p.getTranslations(cm, { system: SCT, code: '138875005' }, null, false));
    expect(none.result).toEqual([]);
    expect(none.statements).toEqual([]);
    // and over HTTP
    const res = await post('ConceptMap/$translate', [{ name: 'url', valueUri: `${SCT}?fhir_cm=${assoc.relation}` },
      { name: 'sourceCoding', valueCoding: { system: SCT, code } }]);
    expect(res.status).toBe(200);
    expect(res.body.parameter.find(x => x.name === 'result').valueBoolean).toBe(true);
    expect(statementsOf(res)).toEqual([SNOMED_CT_STATEMENT]);
  });

  test('a page: the statement at its foot, and in the header', async () => {
    const res = await post('ValueSet/$expand', [{ name: 'valueSet', resource: valueSet(sctIsA) }], 'text/html');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(statementsOf(res)).toEqual([SNOMED_CT_STATEMENT]);
    expect(res.text).toContain(statementsHtml([SNOMED_CT_STATEMENT]));
  });
});

describe('client statements over HTTP (CPT)', () => {
  const { importCptV2FromClassic } = require('../../tx/importers/import-cpt-v2-classic.module');
  const { CptV2Factory } = require('../../tx/sqlite-v2/cpt');
  const CPT = 'http://www.ama-assn.org/go/cpt';
  let app, dir, factory;
  beforeAll(async () => {
    app = await getTestApp();
    dir = tmpDir('client-statements-cpt-');
    const dest = path.join(dir, 'cpt-fragment.v2.db');
    await importCptV2FromClassic({ source: path.join(__dirname, '..', '..', 'tx', 'data', 'cpt-fragment.db'), dest, overwrite: true, log: () => {} });
    factory = new CptV2Factory(getTxModule().i18n, dest);
    await factory.load();
    getTxModule().endpoints[0].provider.codeSystemFactories.set(CPT, factory);
  }, 60000);
  afterAll(async () => {
    await shutdownTestApp();
    if (factory && factory.store) factory.store.close();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  });

  const post = (p, parameter) => request(app).post('/tx/r5/' + p).set('Content-Type', 'application/json').set('Accept', 'application/fhir+json')
    .send({ resourceType: 'Parameters', parameter });

  test('$lookup and $validate-code of a CPT code: the CPT statement', async () => {
    for (const op of ['CodeSystem/$lookup', 'CodeSystem/$validate-code']) {
      const res = await post(op, [{ name: op.endsWith('lookup') ? 'system' : 'url', valueUri: CPT }, { name: 'code', valueCode: '99202' }]);
      expect(res.status).toBe(200);
      expect(statementsOf(res)).toEqual([CPT_STATEMENT]);
    }
  });

  test('a CPT code that isn\'t there: none', async () => {
    const res = await post('CodeSystem/$validate-code', [{ name: 'url', valueUri: CPT }, { name: 'code', valueCode: '00000' }]);
    expect(res.status).toBe(200);
    expect(res.headers['x-copyright-statement']).toBeUndefined();
  });
});
